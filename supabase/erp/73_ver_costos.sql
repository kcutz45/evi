-- =====================================================================
-- 73_ver_costos.sql — EVI ERP
-- PROPÓSITO: Permiso «Ver costos» y las consultas que entregan costos solo
--            a quien puede verlos. NO cierra nada todavía: eso lo hace el 74,
--            después de publicar la app.
--
-- POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): los costos se ven según el
--            permiso de la persona. Quien compra necesita el costo y la línea
--            de tiempo del producto para decidir; quien solo cobra, no.
--
-- DECISIONES:
--   - Un solo lugar decide quién ve costos: app.cost_permissions().
--   - Quien compra, recibe, paga, pone precios o ve reportes ya los ve por
--     ese permiso; «costos.ver» sirve para darlos sin nada más.
--   - A un miembro que no ve costos las listas le llegan vacías (no error): la
--     pantalla sigue sirviendo, sin el costo.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 57, 59 a 63 y 65 a 72 (no necesita 58 ni 64).
-- USADO EN:   services/erp/costosService.ts
-- PROBADO EN: tests/ver_costos.mjs
-- =====================================================================

insert into public.permissions (code, description)
values ('costos.ver', 'Ver costos y la línea de tiempo del producto')
on conflict do nothing;
insert into public.role_permissions (role_code, permission_code)
values ('dueno', 'costos.ver'), ('gerente', 'costos.ver'), ('contador', 'costos.ver'),
       ('regente', 'costos.ver'), ('bodeguero', 'costos.ver')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 1. Quién ve qué. La app repite estas listas en lib/costos.ts.
-- ---------------------------------------------------------------------
create or replace function app.cost_permissions()
returns text[] language sql immutable set search_path = '' as $$
  select array['costos.ver', 'compra.pedir', 'compra.recibir', 'compra.facturar', 'compra.anular',
               'pago.registrar', 'precios.editar', 'inventario.inicial', 'inventario.ajustar', 'reportes.ver'];
$$;

-- Pedidos, entregas y proveedores: además, quien revisa entregas (sin costos),
-- quien edita proveedores y quien concilia caja (ve a quién se le pagó).
create or replace function app.purchase_permissions()
returns text[] language sql immutable set search_path = '' as $$
  select app.cost_permissions() || array['compra.revisar', 'proveedores.editar', 'caja.cuadrar'];
$$;

-- Empresas donde la persona tiene alguno de esos permisos. En una política se
-- calcula una vez por consulta y no una por fila.
create or replace function app.companies_with(p_permissions text[])
returns setof uuid language sql stable security definer set search_path = '' as $$
  select distinct m.company_id
    from public.company_members m
   where m.user_id = (select auth.uid()) and m.active
     and (m.valid_until is null or m.valid_until > now())
     and exists (select 1 from unnest(p_permissions) x where app.has_permission(m.company_id, x));
$$;

create or replace function app.sees_costs(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_company in (select app.companies_with(app.cost_permissions()));
$$;

-- ---------------------------------------------------------------------
-- 2. Costos de tablas que otros también leen (movimientos, pedidos, ventas).
-- ---------------------------------------------------------------------
create or replace function public.move_costs(p_company uuid, p_moves bigint[])
returns table (id bigint, unit_cost numeric) language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  return query
    select m.id, m.unit_cost from public.stock_moves m
     where m.company_id = p_company and m.id = any (p_moves) and app.sees_costs(p_company);
end;
$$;

create or replace function public.order_line_costs(p_company uuid, p_orders uuid[])
returns table (id uuid, unit_cost numeric, cost_as_paid boolean) language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  return query
    select l.id, l.unit_cost, l.cost_as_paid
      from public.purchase_order_lines l join public.purchase_orders o on o.id = l.order_id
     where o.company_id = p_company and o.id = any (p_orders) and app.sees_costs(p_company);
end;
$$;

-- Solo de las ventas que la persona ya puede ver (cierre a ciegas, 35).
create or replace function public.sale_line_costs(p_company uuid, p_lines uuid[])
returns table (id uuid, unit_cost numeric) language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  return query
    select l.id, l.unit_cost
      from public.sale_lines l join public.sales s on s.id = l.sale_id
     where s.company_id = p_company and l.id = any (p_lines) and app.sees_costs(p_company)
       and app.cash_row_visible(s.company_id, s.cash_session_id, s.created_by);
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Al vender: ¿queda por debajo del costo? Responde sí o no, sin el costo.
--    p_lines: [{"total": 25.00, "items": {"<variante>": 12}}, …]
-- ---------------------------------------------------------------------
create or replace function public.lines_below_cost(p_company uuid, p_lines jsonb)
returns boolean[] language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.has_permission(p_company, 'venta.confirmar') then
    perform app.fail('SIN_PERMISO');
  end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) > 200 then
    perform app.fail('DATO_INVALIDO');
  end if;
  return coalesce((
    select array_agg((l.value ->> 'total')::numeric < round(coalesce((
             select sum(i.value::numeric * c.avg_cost)
               from jsonb_each_text(l.value -> 'items') i
               join public.variant_costs c on c.company_id = p_company and c.variant_id = i.key::uuid), 0) - 0.00000001, 2)
           order by l.ordinality)
      from jsonb_array_elements(p_lines) with ordinality l), '{}');
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Línea de tiempo: lo comprado y lo vendido por mes, en unidades. Quien
--    compra no ve las ventas de la caja; aquí recibe solo cantidades.
-- ---------------------------------------------------------------------
create or replace function public.product_timeline(p_company uuid, p_variants uuid[], p_months integer default 12)
returns table (month date, bought numeric, sold numeric) language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.sees_costs(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  return query
    select date_trunc('month', m.business_date)::date,
           coalesce(sum(case m.document_type when 'receipt' then m.quantity when 'receipt_void' then -m.quantity end), 0),
           coalesce(sum(case m.document_type when 'sale' then m.quantity when 'sale_void' then -m.quantity end), 0)
      from public.stock_moves m
     where m.company_id = p_company and m.variant_id = any (p_variants)
       and m.document_type in ('receipt', 'receipt_void', 'sale', 'sale_void')
       and m.business_date >= (date_trunc('month', app.gt_today()) - make_interval(months => least(greatest(p_months, 1), 36) - 1))::date
     group by 1 order by 1 desc;
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos. Las políticas (74) corren como la persona: necesitan ejecutarlas.
-- ---------------------------------------------------------------------
revoke all on function app.cost_permissions(), app.purchase_permissions(), app.companies_with(text[]), app.sees_costs(uuid) from public, anon;
grant execute on function app.cost_permissions(), app.purchase_permissions(), app.companies_with(text[]), app.sees_costs(uuid) to authenticated;
revoke execute on function public.move_costs(uuid, bigint[]), public.order_line_costs(uuid, uuid[]), public.sale_line_costs(uuid, uuid[]),
  public.lines_below_cost(uuid, jsonb), public.product_timeline(uuid, uuid[], integer) from public, anon;
grant execute on function public.move_costs(uuid, bigint[]), public.order_line_costs(uuid, uuid[]), public.sale_line_costs(uuid, uuid[]),
  public.lines_below_cost(uuid, jsonb), public.product_timeline(uuid, uuid[], integer) to authenticated;

notify pgrst, 'reload schema';
