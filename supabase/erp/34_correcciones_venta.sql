-- =====================================================================
-- 34_correcciones_venta.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Tres correcciones de lo ya corrido en Supabase:
--   1. Combos: activarlos y sumar regalos al cupo lo puede hacer el Dueño
--      de la empresa (miembro con rol «dueno»), no solo el dueño general
--      de la cuenta.
--   2. Escala por producto madre: la escala de precio se mide con todo lo
--      que la venta lleva de esa presentación, sumando los sabores.
--   3. Reporte del contador: cada compra trae el régimen del proveedor.
--
-- POR QUÉ EXISTE: docs/ERP_CAMBIOS_SESION.md («Pendiente»), verificado en
--            el código:
--   1. 33_combos.sql usaba app.require_owner(), que solo mira
--      user_profiles.is_owner: un Dueño invitado a la empresa no podía
--      activar su combo.
--   2. La pantalla (lib/lineasMadre.ts) cobra «6 docenas Nachbx + 6 Chich
--      BBQ» con la escala de 12, pero el servidor medía cada línea sola
--      (6) y lo tomaba como descuento manual: REQUIERE_AUTORIZACION.
--   3. El reporte pintaba «Sin IVA · Corregir» en facturas de Pequeño
--      Contribuyente, que no llevan IVA separado (26 ya rechaza corregirlas).
--
-- REGLAS:
--   - scale_qty lo calcula confirm_sale con las líneas de la venta (mismo
--     presentation_id, sin promoción); lo que mande la pantalla se
--     reemplaza. Nunca baja de la cantidad de la línea.
--   - Las líneas con promoción o combo usan su propia cantidad.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 33.
-- USADO EN:   services/erp/comboService.ts, services/erp/ventaService.ts,
--             services/erp/reporteService.ts
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Combos: Dueño de la empresa
-- ---------------------------------------------------------------------
create or replace function app.require_company_owner(p_company uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not app.is_company_owner(p_company) then
    perform app.fail('SOLO_DUENO');
  end if;
end;
$$;

create or replace function app.promotions_combo_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.kind = 'combo' and new.status = 'activa' and old.status is distinct from 'activa' then
    if new.combo_mode is null then
      perform app.fail('COMBO_INVALIDO');
    end if;
    perform app.require_company_owner(new.company_id);
  end if;
  return new;
end;
$$;

create or replace function public.set_combo_status(p_company uuid, p_promotion uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old text;
begin
  perform app.require_permission(p_company, 'promociones.editar');
  select status into v_old from public.promotions
   where id = p_promotion and company_id = p_company and kind = 'combo' for update;
  if v_old is null or p_status is null or p_status not in ('activa', 'pausada', 'terminada')
     or v_old in ('terminada', 'anulada')
     or (p_status = 'activa' and v_old not in ('borrador', 'pausada'))
     or (p_status = 'pausada' and v_old <> 'activa') then
    perform app.fail('COMBO_ESTADO_INVALIDO', coalesce(v_old, 'null') || ' → ' || coalesce(p_status, 'null'));
  end if;
  if p_status = 'activa' then
    perform app.require_company_owner(p_company);   -- también lo exige el trigger promotions_combo_guard
  end if;
  update public.promotions set status = p_status where id = p_promotion;
  perform app.audit(p_company, 'combo.estado', 'promotions', p_promotion::text,
                    jsonb_build_object('status', v_old), jsonb_build_object('status', p_status));
end;
$$;

create or replace function public.adjust_combo_gifts(p_company uuid, p_promotion uuid, p_delta numeric)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  v_old numeric;
  v_new numeric;
begin
  perform app.require_permission(p_company, 'promociones.editar');
  perform app.require_company_owner(p_company);   -- el cupo es mercadería a Q0: lo decide el Dueño
  select gift_stock into v_old from public.promotions
   where id = p_promotion and company_id = p_company and combo_mode = 'regalo'
     and status not in ('terminada', 'anulada') for update;
  if v_old is null or p_delta is null or p_delta = 0 or p_delta <> trunc(p_delta) or v_old + p_delta < 0 then
    perform app.fail('COMBO_CUPO_INVALIDO');
  end if;
  v_new := v_old + p_delta;
  update public.promotions set gift_stock = v_new where id = p_promotion;
  perform app.audit(p_company, 'combo.cupo', 'promotions', p_promotion::text,
                    jsonb_build_object('gift_stock', v_old), jsonb_build_object('gift_stock', v_new));
  return v_new;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Escala por producto madre. Copia de 33 (sale_add_line) y de 10
--    (confirm_sale); solo cambia la cantidad con que se busca la escala.
-- ---------------------------------------------------------------------
create or replace function app.sale_add_line(
  p_company uuid, p_sale uuid, p_line_no integer, l jsonb, p_price_list uuid, p_from uuid, p_to uuid,
  out o_list_total numeric, out o_line_total numeric, out o_manual_discount numeric,
  out o_cost numeric, out o_below_cost boolean)
language plpgsql set search_path = '' as $$
declare
  v_pres    public.presentations%rowtype;
  v_prod    public.products%rowtype;
  v_variant uuid := (l->>'variant_id')::uuid;
  v_lot     uuid := (l->>'lot_id')::uuid;
  v_qty     numeric := (l->>'quantity')::numeric;
  v_price   numeric := round((l->>'unit_price')::numeric, 2);
  v_line    uuid := gen_random_uuid();
  v_promo   text;
  v_role    text;
  v_rx      uuid;
  v_free    boolean;   -- el precio lo puso el combo, no el cajero
  v_scale   numeric;   -- cantidad con que se busca la escala de precio
begin
  select * into v_pres from public.presentations
   where id = (l->>'presentation_id')::uuid and company_id = p_company and valid_to is null and sellable;
  if v_pres.id is null then
    perform app.fail('PRESENTACION_INVALIDA', coalesce(l->>'presentation_id', 'null'));
  end if;
  -- NaN e Infinity pasan «<= 0» y harían que la escala tome el precio más bajo.
  if v_qty is null or v_qty <= 0 or v_price is null or v_price < 0
     or v_qty in ('NaN', 'Infinity') or v_price in ('NaN', 'Infinity') then
    perform app.fail('LINEA_INVALIDA', p_line_no::text);
  end if;
  select * into v_prod from public.products where id = v_pres.product_id;
  if not v_pres.is_assorted and v_prod.kind <> 'servicio' and not exists (
       select 1 from public.product_variants
        where id = v_variant and product_id = v_prod.id and not archived) then
    perform app.fail('VARIANTE_INVALIDA', p_line_no::text);
  end if;
  if l->>'combo_role' is not null and l->>'promotion_id' is null then
    perform app.fail('COMBO_PAPEL_INVALIDO', p_line_no::text);
  end if;
  if l->>'promotion_id' is not null then
    if exists (select 1 from public.promotions where id = (l->>'promotion_id')::uuid and kind = 'combo') then
      v_role  := coalesce(l->>'combo_role', 'paga');
      v_promo := 'combo_' || app.check_combo_line(p_company, (l->>'promotion_id')::uuid, v_prod.id,
                                                  v_variant, v_pres.id, v_role);
      if v_role = 'regalo' and v_price <> 0 then
        perform app.fail('COMBO_REGALO_CON_PRECIO', p_line_no::text);
      end if;
    else
      v_promo := app.check_promotion(p_company, (l->>'promotion_id')::uuid, v_prod.id, v_variant, v_pres.id, v_lot);
    end if;
  end if;
  if v_prod.sale_condition = 'receta' then
    v_rx := app.sale_prescription(p_company, l->'prescription');
  end if;

  -- La escala se mide con todo lo que lleva la venta de esta presentación (todos los
  -- sabores), como la pantalla. scale_qty lo pone confirm_sale; nunca baja de la línea.
  v_scale := greatest(v_qty, coalesce((l->>'scale_qty')::numeric, v_qty));
  o_list_total := round(app.list_price(p_company, p_price_list, v_pres.id, v_variant, v_scale) * v_qty, 2);
  o_line_total := round(v_price * v_qty, 2);
  if o_line_total > o_list_total then
    perform app.fail('PRECIO_MAYOR_A_LISTA', p_line_no::text);
  end if;
  -- Las pagadas de un combo regalo son venta normal: su descuento sí es manual.
  v_free := v_promo = 'combo_precio' or v_role = 'regalo';
  o_manual_discount := case when v_promo is null or (v_promo = 'combo_regalo' and not v_free)
                            then o_list_total - o_line_total else 0 end;

  insert into public.sale_lines (id, sale_id, line_no, presentation_id, variant_id, lot_id, description,
                                 quantity, factor, list_price, unit_price, discount, line_total,
                                 promotion_id, combo_role, scanned_code, entry_mode, prescription_id)
  values (v_line, p_sale, p_line_no, v_pres.id, v_variant, v_lot, v_prod.name || ' · ' || v_pres.name,
          v_qty, v_pres.factor, round(o_list_total / v_qty, 2), v_price, o_list_total - o_line_total,
          o_line_total, (l->>'promotion_id')::uuid, v_role, l->>'scanned_code',
          coalesce(l->>'entry_mode', 'manual'), v_rx);

  o_cost := app.sale_issue_line(p_company, p_sale, v_line, v_pres, v_prod, v_variant, v_lot,
                                v_qty * v_pres.factor, l->'components', p_from, p_to);
  update public.sale_lines set unit_cost = round(o_cost / (v_qty * v_pres.factor), 4) where id = v_line;
  -- Bajo costo solo con liquidación o combo autorizados, o aprobación del Dueño (LQ04).
  o_below_cost := v_promo is distinct from 'liquidacion' and not coalesce(v_free, false)
                  and o_line_total < round(o_cost, 2);
end;
$$;

create or replace function public.confirm_sale(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_sale     uuid := gen_random_uuid();
  v_core     jsonb := p_payload - 'approvals';
  v_ses      public.cash_sessions%rowtype;
  v_cust     public.customers%rowtype;
  v_loc      uuid;
  v_list_id  uuid;
  r          record;
  l          jsonb;
  i          integer := 0;
  v_list     numeric := 0;
  v_total    numeric := 0;
  v_manual   numeric := 0;
  v_cost     numeric := 0;
  v_below    boolean := false;
  v_paying   numeric;
  v_debt     numeric;
  v_paid     numeric;
begin
  perform app.require_permission(p_company, 'venta.confirmar');
  v_existing := app.idem_begin(p_company, p_key, 'sale', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  perform app.assert_period_open(p_company, app.gt_today());
  if jsonb_array_length(coalesce(p_payload->'lines', '[]'::jsonb)) = 0 then
    perform app.fail('VENTA_VACIA');
  end if;
  v_ses  := app.open_session(p_company, (p_payload->>'cash_session_id')::uuid);
  v_cust := app.sale_customer(p_company, (p_payload->>'customer_id')::uuid);
  v_loc  := coalesce((p_payload->>'location_id')::uuid,
                     (select location_id from public.cash_registers where id = v_ses.register_id));
  -- Solo tienda, camión u otra ubicación marcada "se vende desde aquí".
  if not exists (select 1 from public.locations
                  where id = v_loc and company_id = p_company and is_sellable and not archived) then
    perform app.fail('UBICACION_NO_VENDIBLE');
  end if;
  v_list_id := coalesce((p_payload->>'price_list_id')::uuid, v_cust.price_list_id);

  insert into public.sales (id, company_id, customer_id, customer_nit, customer_name, price_list_id,
                            cash_session_id, location_id, idempotency_key, request_hash)
  values (v_sale, p_company, v_cust.id, v_cust.nit, v_cust.name, v_list_id, v_ses.id, v_loc,
          p_key, app.payload_hash(p_payload));

  for l in select value from jsonb_array_elements(p_payload->'lines') loop
    i := i + 1;
    -- Escala por madre: «6 docenas de Nachbx + 6 de Chich BBQ» cobra la escala de 12.
    -- Lo calcula el servidor (lo que mande la pantalla en scale_qty se reemplaza).
    -- Las líneas con promoción o combo se cobran aparte, con su propia cantidad.
    if jsonb_typeof(l) <> 'object' then
      perform app.fail('LINEA_INVALIDA', i::text);
    end if;
    l := l - 'scale_qty';
    if l->>'promotion_id' is null then
      l := l || jsonb_build_object('scale_qty', (
        select sum((x->>'quantity')::numeric) from jsonb_array_elements(p_payload->'lines') x
         where (x->>'presentation_id')::uuid = (l->>'presentation_id')::uuid and x->>'promotion_id' is null));
    end if;
    select * into r from app.sale_add_line(p_company, v_sale, i, l, v_list_id, v_loc,
                                           app.system_location(p_company, 'clientes'));
    v_list := v_list + r.o_list_total;
    v_total := v_total + r.o_line_total;
    v_manual := v_manual + r.o_manual_discount;
    v_cost := v_cost + r.o_cost;
    v_below := v_below or r.o_below_cost;
  end loop;

  if p_payload ? 'expected_total' and (p_payload->>'expected_total')::numeric <> v_total then
    perform app.fail('TOTAL_NO_COINCIDE', 'la pantalla dice ' || (p_payload->>'expected_total') || ', el servidor ' || v_total);
  end if;

  -- Crédito (D01-D03): con nombre, sin bloqueo y dentro del límite.
  v_paying := coalesce((select sum(round((x->>'amount')::numeric, 2))
                          from jsonb_array_elements(coalesce(p_payload->'payments', '[]'::jsonb)) x), 0);
  v_debt := v_total - v_paying;
  if v_debt > 0 and not coalesce((p_payload->>'is_credit')::boolean, false) then
    perform app.fail('PAGO_INCOMPLETO', 'faltan ' || v_debt);
  end if;
  if v_debt > 0 and v_cust.nit = 'CF' then
    perform app.fail('CREDITO_SIN_CLIENTE', 'el crédito es para clientes con NIT');
  end if;

  perform app.sale_check_approvals(p_company, p_key, v_core, p_payload->'approvals', v_list, v_manual, v_below,
    v_debt > 0 and (v_cust.credit_blocked
                    or app.customer_balance(p_company, v_cust.id) + v_debt > v_cust.credit_limit),
    v_debt);

  v_paid := app.sale_post(p_company, v_sale, v_ses, v_cust.id, p_payload->'payments', v_total, v_cost);

  update public.sales
     set status = 'confirmada', number = app.next_number(p_company, 'V'),
         subtotal = v_list, discount = v_list - v_total, total = v_total, cost_total = round(v_cost, 2),
         amount_paid = v_paid,
         payment_status = case when v_paid = v_total then 'pagada' when v_paid = 0 then 'pendiente' else 'parcial' end,
         fiscal_status = 'pendiente',
         is_credit = v_debt > 0,
         due_date = case when v_debt > 0 then coalesce((p_payload->>'due_date')::date,
                                                       app.gt_today() + v_cust.credit_days) end,
         approval_id = coalesce((p_payload->'approvals'->>'descuento')::uuid,
                                (p_payload->'approvals'->>'bajo_costo')::uuid),
         confirmed_by = auth.uid(), confirmed_at = now()
   where id = v_sale;

  perform app.idem_finish(p_company, p_key, v_sale);
  perform app.audit(p_company, 'venta.confirmar', 'sales', v_sale::text, null,
                    jsonb_build_object('total', v_total, 'costo', round(v_cost, 2)));
  return v_sale;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Reporte del contador. Copia de 25; agrega 'regimen' a cada compra.
-- ---------------------------------------------------------------------
create or replace function public.accountant_month_report(p_company uuid, p_year int, p_month int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_desde date;
  v_hasta date;
begin
  perform app.require_permission(p_company, 'reportes.ver');
  if p_month is null or p_year is null or p_month not between 1 and 12 or p_year not between 2020 and 2100 then
    perform app.fail('PERIODO_INVALIDO', p_year || '-' || p_month);
  end if;
  v_desde := make_date(p_year, p_month, 1);
  v_hasta := (v_desde + interval '1 month - 1 day')::date;

  return jsonb_build_object(
    'generado_en', now(),
    'periodo', jsonb_build_object('desde', v_desde, 'hasta', v_hasta,
      'estado', coalesce((select status from public.periods
                           where company_id = p_company and year = p_year and month = p_month), 'abierto')),

    -- Libro de compras: una fila por documento del mes.
    'compras', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', i.id, 'fecha', i.invoice_date, 'tipo', i.doc_kind, 'serie', i.fel_series, 'numero', i.fel_number,
               'nit', s.nit, 'proveedor', s.name, 'regimen', s.tax_regime, 'base', i.total - i.vat, 'iva', i.vat, 'total', i.total,
               'pago', i.payment_status, 'pendiente_papel', i.fel_number like 'PEND-%')
             order by i.invoice_date, i.fel_series, i.fel_number)
        from public.supplier_invoices i
        join public.suppliers s on s.id = i.supplier_id and s.company_id = p_company
       where i.company_id = p_company and i.status = 'confirmada'
         and i.invoice_date between v_desde and v_hasta), '[]'::jsonb),

    'ventas', (
      select jsonb_build_object('cantidad', count(*), 'base', coalesce(sum(total - vat), 0),
                                'iva', coalesce(sum(vat), 0), 'total', coalesce(sum(total), 0))
        from public.sales
       where company_id = p_company and status = 'confirmada'
         and business_date between v_desde and v_hasta),

    'iva', jsonb_build_object(
      'debito', (select coalesce(sum(vat), 0) from public.sales
                  where company_id = p_company and status = 'confirmada'
                    and business_date between v_desde and v_hasta),
      'credito', (select coalesce(sum(vat), 0) from public.supplier_invoices
                   where company_id = p_company and status = 'confirmada' and doc_kind = 'factura'
                     and invoice_date between v_desde and v_hasta)),

    -- Totales por motivo y el detalle (con nota) para gastos y cargos.
    'dinero', coalesce((
      select jsonb_agg(jsonb_build_object('motivo', reason, 'entra', direction = 'entra',
                                          'cantidad', n, 'total', t) order by reason, direction)
        from (select reason, direction, count(*) n, sum(amount) t
                from public.money_movements
               where company_id = p_company and movement_date between v_desde and v_hasta
               group by reason, direction) x), '[]'::jsonb),
    'movimientos', coalesce((
      select jsonb_agg(jsonb_build_object('fecha', m.movement_date, 'cuenta', a.name, 'destino', ta.name, 'motivo', m.reason,
                                          'entra', m.direction = 'entra', 'monto', m.amount, 'nota', m.note)
             order by m.movement_date, m.created_at)
        from public.money_movements m
        join public.money_accounts a on a.id = m.money_account_id and a.company_id = p_company
        left join public.money_accounts ta on ta.id = m.to_account_id and ta.company_id = p_company
       where m.company_id = p_company and m.movement_date between v_desde and v_hasta), '[]'::jsonb),

    'pagos', coalesce((
      select jsonb_agg(jsonb_build_object('fecha', p.payment_date, 'proveedor', coalesce(s.name, pc.name, 'Otro'), 'cuenta', a.name,
                                          'metodo', p.method, 'referencia', p.reference, 'monto', p.amount)
             order by p.payment_date, p.created_at)
        from public.payments p
        left join public.suppliers s on s.id = p.supplier_id and s.company_id = p_company
        left join public.companies pc on pc.id = p.partner_company_id
        join public.money_accounts a on a.id = p.money_account_id and a.company_id = p_company
       where p.company_id = p_company and p.direction = 'saliente' and p.status = 'confirmado'
         and p.customer_id is null
         and p.payment_date between v_desde and v_hasta), '[]'::jsonb),

    'saldos', coalesce((
      select jsonb_agg(jsonb_build_object('cuenta', a.name, 'tipo', a.kind, 'archivada', a.archived, 'saldo', coalesce(b.saldo, 0))
             order by a.kind, a.name)
        from public.money_accounts a
        left join lateral (
          select sum(l.debit - l.credit) saldo
            from public.ledger_lines l
            join public.ledger_entries e on e.id = l.entry_id
           where l.account_id = a.ledger_account_id and l.company_id = p_company and e.entry_date <= v_hasta) b on true
       where a.company_id = p_company and (not a.archived or coalesce(b.saldo, 0) <> 0)), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------
revoke all on function app.require_company_owner(uuid) from public, anon, authenticated;
revoke all on function app.sale_add_line(uuid, uuid, integer, jsonb, uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.confirm_sale(uuid, uuid, jsonb) from public, anon;
grant execute on function public.confirm_sale(uuid, uuid, jsonb) to authenticated;
revoke execute on function public.accountant_month_report(uuid, int, int) from public, anon;
grant execute on function public.accountant_month_report(uuid, int, int) to authenticated;

notify pgrst, 'reload schema';
