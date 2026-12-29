-- =====================================================================
-- 62_cotizar_despues.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: La lista de compra del día: lo que se deja para cotizar con
--            otro proveedor, cuánto se necesita y qué costo dio cada uno.
--
-- POR QUÉ EXISTE: Quien compra pregunta en varios puntos antes de decidir
--            (dueño, 28-dic-2026; docs/PROPUESTA_COMPRAS.md, etapa 4). En la
--            base la ven todos los que compran, desde cualquier teléfono.
--
-- REGLAS:
--   - No mueve inventario, dinero ni libro: solo es una lista.
--   - La ven y la cambian quienes piden o reciben compras.
--   - Una sola fila pendiente por producto y presentación: anotarlo otra vez
--     cambia la cantidad y suma el costo del nuevo proveedor.
--   - El costo se guarda como lo dijo el proveedor (con IVA si lo trae) y
--     solo si se escribió: el sugerido por la app no es una cotización.
--   - Sale sola al comprar o pedir el producto. Recibir un pedido hecho antes
--     de anotarlo no la quita: esa mercadería es de otra compra.
--   - Re-ejecutable. No cambia compras ni pedidos existentes.
--
-- DEPENDE DE: 30_pedidos.sql. No necesita el 58.
-- PROBADO EN: tests/cotizar_despues.mjs
-- USADO EN:   services/erp/cotizarService.ts
-- =====================================================================

create table if not exists public.purchase_quotes (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  presentation_id  uuid not null references public.presentations(id),
  variant_id       uuid not null references public.product_variants(id),
  quantity         numeric(14,3) not null check (quantity > 0),
  status           text not null default 'pendiente' check (status in ('pendiente', 'comprada', 'quitada')),
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now(),
  closed_by        uuid,
  closed_at        timestamptz
);
create unique index if not exists purchase_quotes_pending_uidx
  on public.purchase_quotes (company_id, variant_id, presentation_id) where status = 'pendiente';

create table if not exists public.purchase_quote_prices (
  quote_id     uuid not null references public.purchase_quotes(id),
  supplier_id  uuid not null references public.suppliers(id),
  unit_cost    numeric(14,4) not null check (unit_cost > 0),   -- por presentación, como lo dijo el proveedor
  quoted_by    uuid not null default auth.uid(),
  quoted_at    timestamptz not null default now(),
  primary key (quote_id, supplier_id)
);

-- Nadie las lee ni escribe directo: solo por las funciones de abajo.
alter table public.purchase_quotes enable row level security;
alter table public.purchase_quote_prices enable row level security;
revoke all on public.purchase_quotes, public.purchase_quote_prices from public, anon, authenticated;

create or replace function app.require_buyer(p_company uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not (app.has_permission(p_company, 'compra.pedir') or app.has_permission(p_company, 'compra.recibir')) then
    perform app.fail('SIN_PERMISO', 'compra.pedir');
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- p_items = [{"presentation_id","variant_id","quantity","unit_cost"?}]
-- p_supplier: a quién se le preguntó; null si todavía a nadie.
-- ---------------------------------------------------------------------
create or replace function public.quote_later(p_company uuid, p_supplier uuid, p_items jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l       jsonb;
  v_pres  uuid;
  v_var   uuid;
  v_qty   numeric;
  v_cost  numeric;
  v_id    uuid;
begin
  perform app.require_buyer(p_company);
  if p_supplier is not null and not exists (select 1 from public.suppliers
       where id = p_supplier and company_id = p_company and not archived) then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    perform app.fail('DOCUMENTO_VACIO');
  end if;
  for l in select value from jsonb_array_elements(p_items) loop
    v_pres := (l->>'presentation_id')::uuid;
    v_var  := (l->>'variant_id')::uuid;
    v_qty  := round((l->>'quantity')::numeric, 3);
    v_cost := round((l->>'unit_cost')::numeric, 4);
    -- El tope también deja fuera NaN e infinito.
    if not exists (select 1 from public.presentations p
                     join public.product_variants v on v.product_id = p.product_id and v.id = v_var and v.company_id = p_company
                    where p.id = v_pres and p.company_id = p_company)
       or v_qty is null or v_qty <= 0 or v_qty > 1000000
       or (v_cost is not null and (v_cost < 0 or v_cost > 10000000)) then
      perform app.fail('LINEA_INVALIDA', coalesce(v_pres::text, ''));
    end if;
    insert into public.purchase_quotes (company_id, presentation_id, variant_id, quantity)
    values (p_company, v_pres, v_var, v_qty)
    on conflict (company_id, variant_id, presentation_id) where status = 'pendiente'
    do update set quantity = excluded.quantity
    returning id into v_id;
    if p_supplier is not null and v_cost > 0 then
      insert into public.purchase_quote_prices (quote_id, supplier_id, unit_cost)
      values (v_id, p_supplier, v_cost)
      on conflict (quote_id, supplier_id)
      do update set unit_cost = excluded.unit_cost, quoted_by = auth.uid(), quoted_at = now();
    end if;
  end loop;
end;
$$;

create or replace function public.quote_later_remove(p_company uuid, p_quote uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_buyer(p_company);
  -- Si otra persona ya la quitó o la compró, no hay nada que hacer.
  update public.purchase_quotes set status = 'quitada', closed_by = auth.uid(), closed_at = now()
   where id = p_quote and company_id = p_company and status = 'pendiente';
end;
$$;

create or replace function public.quote_later_list(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_buyer(p_company);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', q.id, 'variante_id', q.variant_id, 'presentacion_id', q.presentation_id, 'cantidad', q.quantity,
             'desde', (q.created_at at time zone 'America/Guatemala')::date,
             'costos', coalesce((
               select jsonb_agg(jsonb_build_object('proveedor_id', s.id, 'proveedor', s.name, 'costo', c.unit_cost)
                                order by c.unit_cost, c.quoted_at desc)
                 from public.purchase_quote_prices c join public.suppliers s on s.id = c.supplier_id
                where c.quote_id = q.id), '[]'::jsonb)) order by q.created_at, p.name, v.name, r.factor desc, q.id)
      from public.purchase_quotes q
      join public.product_variants v on v.id = q.variant_id
      join public.products p on p.id = v.product_id
      join public.presentations r on r.id = q.presentation_id
     where q.company_id = p_company and q.status = 'pendiente'), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------
-- Comprado o pedido, en cualquier presentación: sale de la lista.
-- ---------------------------------------------------------------------
create or replace function app.close_quotes(p_company uuid, p_variant uuid, p_before timestamptz)
returns void language sql security definer set search_path = '' as $$
  update public.purchase_quotes set status = 'comprada', closed_by = auth.uid(), closed_at = now()
   where company_id = p_company and variant_id = p_variant and status = 'pendiente' and created_at <= p_before;
$$;

create or replace function app.quotes_after_order_line()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform app.close_quotes(o.company_id, new.variant_id, o.created_at)
     from public.purchase_orders o where o.id = new.order_id;
  return null;
end;
$$;
drop trigger if exists purchase_order_lines_quotes on public.purchase_order_lines;
create trigger purchase_order_lines_quotes after insert on public.purchase_order_lines
  for each row when (not new.is_bonus) execute function app.quotes_after_order_line();

create or replace function app.quotes_after_receipt_line()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform app.close_quotes(r.company_id, new.variant_id, coalesce(o.created_at, r.created_at))
     from public.purchase_receipts r left join public.purchase_orders o on o.id = r.order_id
    where r.id = new.receipt_id;
  return null;
end;
$$;
drop trigger if exists purchase_receipt_lines_quotes on public.purchase_receipt_lines;
create trigger purchase_receipt_lines_quotes after insert on public.purchase_receipt_lines
  for each row when (not new.is_bonus) execute function app.quotes_after_receipt_line();

revoke all on function app.require_buyer(uuid) from public, anon, authenticated;
revoke all on function app.close_quotes(uuid, uuid, timestamptz) from public, anon, authenticated;
revoke all on function app.quotes_after_order_line() from public, anon, authenticated;
revoke all on function app.quotes_after_receipt_line() from public, anon, authenticated;
revoke execute on function public.quote_later(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.quote_later_remove(uuid, uuid) from public, anon;
revoke execute on function public.quote_later_list(uuid) from public, anon;
grant execute on function public.quote_later(uuid, uuid, jsonb) to authenticated;
grant execute on function public.quote_later_remove(uuid, uuid) to authenticated;
grant execute on function public.quote_later_list(uuid) to authenticated;

notify pgrst, 'reload schema';
