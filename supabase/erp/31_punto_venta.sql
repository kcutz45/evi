-- =====================================================================
-- 31_punto_venta.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Lo que le falta a 10_rpc_ventas_caja.sql para el punto de
--            venta: buscar un producto para vender (lector o texto) en
--            una sola llamada, el estado de la caja y su turno, y que el
--            Dueño pueda cuadrar su propia caja.
--
-- POR QUÉ EXISTE: docs/ERP_VENTAS.md. El lector de código necesita una
--            respuesta rápida (presentación, variante, existencia y
--            escalas de precio juntas). La pantalla de caja necesita las
--            ventas del turno sin poder deducir el efectivo esperado.
--
-- REGLAS:
--   - Solo lectura en pos_lookup y cash_session_summary.
--   - Una sola caja por ahora (decidido con el dueño): la primera no
--     archivada, por nombre.
--   - Cierre a ciegas: con el turno abierto, quien lo abrió no ve el
--     fondo, el efectivo cobrado, las entradas ni las salidas (con eso
--     se suma el esperado). Los ve el Dueño, o quien cuadra y no abrió.
--   - Las escalas que muestra la pantalla salen de app.list_price: lo
--     que se ve es exactamente lo que cobra confirm_sale.
--   - Cuadre: un cajero nunca cuadra su propia caja; el Dueño sí, y la
--     auditoría lo marca como «propio».
--   - Fuera del punto de venta por ahora: cajas surtidas y productos con
--     receta (necesitan pantallas propias).
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 30 (en especial 10_rpc_ventas_caja.sql).
-- USADO EN:   services/erp/ventaService.ts, services/erp/cajaService.ts
-- =====================================================================

-- Índices para el resumen del turno y la lista de turnos por cuadrar.
create index if not exists sales_cash_session_idx on public.sales (cash_session_id, status);
create index if not exists payments_cash_session_idx on public.payments (cash_session_id)
  where cash_session_id is not null;
create index if not exists cash_movements_session_idx on public.cash_movements (session_id);
create index if not exists cash_sessions_register_closed_idx on public.cash_sessions (register_id, closed_at)
  where status = 'cerrada';

-- ---------------------------------------------------------------------
-- Ayudantes
-- ---------------------------------------------------------------------

-- Dueño de la empresa: dueño general (perfil) o miembro con rol dueño.
create or replace function app.is_company_owner(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_owner() or exists (
    select 1 from public.company_members m
     where m.company_id = p_company and m.user_id = auth.uid() and m.active and m.role_code = 'dueno'
       and (m.valid_until is null or m.valid_until > now()));
$$;

-- Escalas de una presentación: en cada cantidad mínima que tiene algún
-- precio (de la lista pedida o la principal) se pregunta a app.list_price
-- cuánto cobraría, y se guardan solo los cortes donde el precio cambia.
create or replace function app.pos_price_tiers(p_company uuid, p_list uuid, p_presentation uuid, p_variant uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_qty   numeric;
  v_price numeric;
  v_prev  numeric;
  v_tiers jsonb := '[]'::jsonb;
begin
  for v_qty in
    select distinct m from (
      select 1::numeric as m
      union
      select p.min_qty from public.prices p
       where p.company_id = p_company and p.presentation_id = p_presentation
         and (p.variant_id is null or p.variant_id = p_variant)
         and p.valid_to is null and p.valid_from <= now()
         and (p.price_list_id = p_list or p.price_list_id =
              (select id from public.price_lists where company_id = p_company and is_default))) q
    order by m
  loop
    begin
      v_price := app.list_price(p_company, p_list, p_presentation, p_variant, v_qty);
    exception when others then
      v_price := null;   -- sin precio para esa cantidad (PRECIO_NO_DEFINIDO)
    end;
    if v_price is not null and v_price is distinct from v_prev then
      v_tiers := v_tiers || jsonb_build_array(jsonb_build_object('desde', v_qty, 'precio', v_price));
      v_prev := v_price;
    end if;
  end loop;
  return v_tiers;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: buscar para vender.
-- Si el texto es un código vigente, devuelve solo eso (por_codigo = true;
-- no_vendible = true si el código existe pero eso no se vende aquí).
-- Si no, busca por nombre, marca, nombre de variante o SKU exacto.
-- Devuelve {"por_codigo", "no_vendible", "resultados": [{presentacion_id,
--   variante_id, producto_id, producto, presentacion, variante, factor,
--   unidad, codigo, existencia (en unidades base, en la ubicación de la
--   caja), controla_vencimiento, precios: [{desde, precio}]}]}
-- ---------------------------------------------------------------------
create or replace function public.pos_lookup(p_company uuid, p_register uuid, p_query text,
                                             p_price_list uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_q     text := trim(coalesce(p_query, ''));
  v_code  text;
  v_like  text;
  v_loc   uuid;
  v_found boolean;
  v_rows  jsonb;
begin
  perform app.require_permission(p_company, 'venta.confirmar');
  select location_id into v_loc from public.cash_registers
   where id = p_register and company_id = p_company and not archived;
  if not found then
    perform app.fail('CAJA_INVALIDA');
  end if;
  if v_loc is null then
    perform app.fail('CAJA_SIN_UBICACION');
  end if;
  if char_length(v_q) not between 2 and 64 then
    return jsonb_build_object('por_codigo', false, 'no_vendible', false, 'resultados', '[]'::jsonb);
  end if;
  v_code := app.normalize_barcode(v_q);
  -- % y _ escritos por el usuario se buscan tal cual.
  v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  v_found := exists (select 1 from public.barcodes
                      where company_id = p_company and code = v_code and valid_to is null);

  with cand as (
    -- Por código: el código ya dice la presentación (unidad, fardo, caja).
    select b.presentation_id, v.id as variant_id, b.code
      from public.barcodes b
      join public.presentations pr on pr.id = b.presentation_id
      join public.product_variants v on v.product_id = pr.product_id and not v.archived
                                    and (b.variant_id is null or v.id = b.variant_id)
     where v_found and b.company_id = p_company and b.code = v_code and b.valid_to is null
    union all
    -- Por texto: los filtros de venta van ANTES del límite.
    select x.presentation_id, x.variant_id, null
      from (select pr.id as presentation_id, v.id as variant_id
              from public.products p
              join public.presentations pr on pr.product_id = p.id
              join public.product_variants v on v.product_id = p.id and not v.archived
             where not v_found and p.company_id = p_company
               and not p.archived and p.sale_condition = 'libre'
               and pr.valid_to is null and pr.sellable and not pr.is_assorted
               and (p.name ilike v_like or p.brand ilike v_like or v.name ilike v_like
                    or v.sku = upper(v_q))   -- el SKU se guarda en mayúsculas (14)
             order by lower(p.name), pr.factor
             limit 40) x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'presentacion_id', pr.id, 'variante_id', v.id, 'producto_id', p.id,
           'producto', p.name, 'presentacion', pr.name, 'variante', v.name, 'factor', pr.factor,
           'unidad', p.base_unit, 'codigo', c.code, 'controla_vencimiento', p.controls_expiry,
           'existencia', coalesce((select sum(s.quantity) from public.stock_levels s
                                    where s.company_id = p_company and s.variant_id = v.id
                                      and s.location_id = v_loc), 0),
           'precios', app.pos_price_tiers(p_company, p_price_list, pr.id, v.id))
         order by lower(p.name), pr.factor, v.name), '[]'::jsonb)
    into v_rows
    from cand c
    join public.presentations pr on pr.id = c.presentation_id
    join public.product_variants v on v.id = c.variant_id
    join public.products p on p.id = pr.product_id
   where pr.company_id = p_company and pr.valid_to is null and pr.sellable and not pr.is_assorted
     and not p.archived and p.sale_condition = 'libre';

  return jsonb_build_object('por_codigo', v_found, 'no_vendible', v_found and v_rows = '[]'::jsonb,
                            'resultados', v_rows);
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: estado de la caja.
-- {"caja": null} si la empresa no tiene caja. Si tiene:
-- {"caja": {id, nombre, ubicacion_id, cuenta_id},
--  "turno": null | {id, abierto_en, abierto_por_mi, ventas, total,
--            anuladas, detalle: null | {fondo, formas: {efectivo: Q…},
--            entradas, salidas},
--            lista: [{id, numero, hora, cliente, total, estado,
--                     formas (vacío sin detalle)}]},
--  "por_cuadrar": [{id, abierto_en, cerrado_en, esperado, contado,
--                   diferencia, propio}]}   (solo con caja.cuadrar)
-- ---------------------------------------------------------------------
create or replace function app.session_detail(p_session public.cash_sessions)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'fondo', p_session.opening_amount,
    'formas', coalesce((select jsonb_object_agg(method, monto)
                          from (select method, sum(amount) as monto from public.payments
                                 where cash_session_id = p_session.id and direction = 'entrante'
                                   and status = 'confirmado'
                                 group by method) f), '{}'::jsonb),
    'entradas', (select coalesce(sum(amount), 0) from public.cash_movements
                  where session_id = p_session.id and kind = 'entrada'),
    'salidas', (select coalesce(sum(amount), 0) from public.cash_movements
                 where session_id = p_session.id and kind <> 'entrada'));
$$;

-- p_detail = false: nada con que sumar el efectivo esperado.
create or replace function app.session_report(p_session public.cash_sessions, p_detail boolean)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_session.id, 'abierto_en', p_session.opened_at,
    'abierto_por_mi', p_session.opened_by = auth.uid(),
    'ventas', (select count(*) from public.sales where cash_session_id = p_session.id and status = 'confirmada'),
    'total', (select coalesce(sum(total), 0) from public.sales
               where cash_session_id = p_session.id and status = 'confirmada'),
    'anuladas', (select count(*) from public.sales where cash_session_id = p_session.id and status = 'anulada'),
    'detalle', case when p_detail then app.session_detail(p_session) end,
    'lista', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'numero', s.number, 'hora', s.confirmed_at, 'cliente', s.customer_name,
               'total', s.total, 'estado', s.status,
               'formas', case when not p_detail then '[]'::jsonb else
                           (select coalesce(jsonb_agg(distinct p.method), '[]'::jsonb)
                              from public.payment_allocations a
                              join public.payments p on p.id = a.payment_id
                             where a.sale_id = s.id) end)
             order by s.confirmed_at desc)
        from (select * from public.sales
               where cash_session_id = p_session.id and status in ('confirmada', 'anulada')
               order by confirmed_at desc limit 200) s), '[]'::jsonb));
$$;

create or replace function app.sessions_to_review(p_register uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', s.id, 'abierto_en', s.opened_at, 'cerrado_en', s.closed_at,
           'esperado', s.expected_amount, 'contado', s.counted_amount, 'diferencia', s.difference,
           'propio', s.opened_by = auth.uid() or s.closed_by = auth.uid())
         order by s.closed_at), '[]'::jsonb)
    from (select * from public.cash_sessions
           where register_id = p_register and status = 'cerrada'
           order by closed_at limit 30) s;
$$;

create or replace function public.cash_session_summary(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_reg    public.cash_registers%rowtype;
  v_ses    public.cash_sessions%rowtype;
  v_cuadra boolean := app.has_permission(p_company, 'caja.cuadrar');
begin
  if not app.has_permission(p_company, 'venta.confirmar') then
    perform app.require_permission(p_company, 'caja.abrir');
  end if;
  select * into v_reg from public.cash_registers
   where company_id = p_company and not archived order by name limit 1;
  if v_reg.id is null then
    return jsonb_build_object('caja', null, 'turno', null, 'por_cuadrar', '[]'::jsonb);
  end if;
  select * into v_ses from public.cash_sessions where register_id = v_reg.id and status = 'abierta';
  return jsonb_build_object(
    'caja', jsonb_build_object('id', v_reg.id, 'nombre', v_reg.name,
                               'ubicacion_id', v_reg.location_id, 'cuenta_id', v_reg.money_account_id),
    'turno', case when v_ses.id is null then null else app.session_report(v_ses,
               app.is_company_owner(p_company) or (v_cuadra and v_ses.opened_by is distinct from auth.uid())) end,
    'por_cuadrar', case when v_cuadra then app.sessions_to_review(v_reg.id) else '[]'::jsonb end);
end;
$$;

-- ---------------------------------------------------------------------
-- Cuadre: el Dueño puede cuadrar su propia caja (decidido con el dueño,
-- docs/ERP_VENTAS.md). La regla pasa de la tabla a la función; solo las
-- RPC escriben cash_sessions (12_seguridad.sql da solo lectura).
-- ---------------------------------------------------------------------
alter table public.cash_sessions drop constraint if exists cash_sessions_reviewer;

create or replace function public.review_cash_session(p_company uuid, p_session uuid, p_approval uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_ses    public.cash_sessions%rowtype;
  v_money  uuid;
  v_propio boolean;
begin
  perform app.require_permission(p_company, 'caja.cuadrar');
  select * into v_ses from public.cash_sessions where id = p_session and company_id = p_company for update;
  if v_ses.id is null or v_ses.status <> 'cerrada' then
    perform app.fail('CAJA_NO_CERRADA');
  end if;
  v_propio := v_ses.opened_by = auth.uid() or v_ses.closed_by = auth.uid();
  if v_propio and not app.is_company_owner(p_company) then
    perform app.fail('CUADRE_POR_OTRA_PERSONA');
  end if;
  if v_ses.difference <> 0 and not app.within_limit(p_company, 'diferencia_caja', abs(v_ses.difference), null) then
    perform app.assert_approved(p_company, p_approval, 'diferencia_caja', p_session,
                                jsonb_build_object('session_id', p_session, 'difference', v_ses.difference),
                                abs(v_ses.difference));
  end if;
  v_money := (select money_account_id from public.cash_registers where id = v_ses.register_id);
  -- Sin diferencia, post_ledger no crea asiento (ignora líneas en cero).
  perform app.post_ledger(p_company, app.gt_today(), 'Diferencia de caja', 'cash_session', p_session,
    jsonb_build_array(
      jsonb_build_object('account_id', app.money_ledger_account(p_company, v_money),
                         'debit', greatest(v_ses.difference, 0), 'credit', greatest(-v_ses.difference, 0),
                         'money_account_id', v_money),
      jsonb_build_object('account', 'diferencias_caja',
                         'debit', greatest(-v_ses.difference, 0), 'credit', greatest(v_ses.difference, 0))));
  update public.cash_sessions
     set status = 'cuadrada', reviewed_by = auth.uid(), reviewed_at = now(), difference_approval_id = p_approval
   where id = p_session;
  perform app.audit(p_company, 'caja.cuadrar', 'cash_sessions', p_session::text, null,
                    jsonb_build_object('diferencia', v_ses.difference, 'propio', v_propio));
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------
revoke execute on function app.is_company_owner(uuid) from public, anon, authenticated;
revoke execute on function app.pos_price_tiers(uuid, uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function app.session_detail(public.cash_sessions) from public, anon, authenticated;
revoke execute on function app.session_report(public.cash_sessions, boolean) from public, anon, authenticated;
revoke execute on function app.sessions_to_review(uuid) from public, anon, authenticated;
revoke execute on function public.pos_lookup(uuid, uuid, text, uuid) from public, anon;
revoke execute on function public.cash_session_summary(uuid) from public, anon;
revoke execute on function public.review_cash_session(uuid, uuid, uuid) from public, anon;
grant execute on function public.pos_lookup(uuid, uuid, text, uuid) to authenticated;
grant execute on function public.cash_session_summary(uuid) to authenticated;
grant execute on function public.review_cash_session(uuid, uuid, uuid) to authenticated;
