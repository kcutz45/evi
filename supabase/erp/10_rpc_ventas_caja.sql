-- =====================================================================
-- 10_rpc_ventas_caja.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Operaciones del servidor (RPC) para el punto de venta:
--            abrir, cerrar y cuadrar caja; confirmar y anular ventas;
--            movimientos de efectivo.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3.5, §4.5, §4.6. El navegador
--            nunca escribe ventas, existencias ni asientos: llama a
--            estas funciones, que validan todo en una sola transacción.
--
-- DEPENDE DE: 01 a 09.
-- USADO EN:   src/services (fase 4), pruebas en supabase/erp/tests.
-- =====================================================================

-- =====================================================================
-- Ayudantes de venta (esquema app)
-- =====================================================================

-- Precio de lista: primero la lista del cliente, si no la general; la
-- escala con mayor cantidad mínima que alcance (12 unidades = docena).
create or replace function app.list_price(p_company uuid, p_price_list uuid, p_presentation uuid,
                                          p_variant uuid, p_qty numeric)
returns numeric language plpgsql stable set search_path = '' as $$
declare
  v_list  uuid;
  v_price numeric;
begin
  foreach v_list in array array[p_price_list,
      (select id from public.price_lists where company_id = p_company and is_default)] loop
    continue when v_list is null;
    select p.price into v_price
      from public.prices p
     where p.company_id = p_company and p.price_list_id = v_list
       and p.presentation_id = p_presentation
       and (p.variant_id is null or p.variant_id = p_variant)
       and p.valid_to is null and p.valid_from <= now() and p.min_qty <= p_qty
     order by (p.variant_id is not null) desc, p.min_qty desc
     limit 1;
    if v_price is not null then
      return v_price;
    end if;
  end loop;
  perform app.fail('PRECIO_NO_DEFINIDO', p_presentation::text);
end;
$$;

-- La promoción está activa hoy y aplica a esta línea. Devuelve su tipo.
create or replace function app.check_promotion(p_company uuid, p_promotion uuid, p_product uuid,
                                               p_variant uuid, p_presentation uuid, p_lot uuid)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_kind text;
begin
  select pr.kind into v_kind
    from public.promotions pr
   where pr.id = p_promotion and pr.company_id = p_company and pr.status = 'activa'
     and now() >= pr.starts_at and now() < pr.ends_at
     and (pr.weekdays is null
          or extract(isodow from now() at time zone 'America/Guatemala')::smallint = any (pr.weekdays))
     and exists (
       select 1 from public.promotion_items i
        where i.promotion_id = pr.id
          and (i.product_id = p_product or i.variant_id = p_variant or i.presentation_id = p_presentation
               or i.lot_id = p_lot
               or i.category_id = (select category_id from public.products where id = p_product)));
  if v_kind is null then
    perform app.fail('PROMOCION_NO_APLICA', p_promotion::text);
  end if;
  -- Liquidación: solo los lotes autorizados (LQ02).
  if v_kind = 'liquidacion' and not exists (
       select 1 from public.promotion_items
        where promotion_id = p_promotion and lot_id is not distinct from p_lot and p_lot is not null) then
    perform app.fail('LIQUIDACION_OTRO_LOTE');
  end if;
  return v_kind;
end;
$$;

create or replace function app.sale_customer(p_company uuid, p_customer uuid)
returns public.customers language plpgsql stable set search_path = '' as $$
declare
  v_row public.customers%rowtype;
begin
  if p_customer is null then
    select * into v_row from public.customers
     where company_id = p_company and nit = 'CF' and not archived
     order by created_at limit 1;
  else
    select * into v_row from public.customers
     where id = p_customer and company_id = p_company and not archived;
  end if;
  if v_row.id is null then
    perform app.fail('CLIENTE_INVALIDO');
  end if;
  return v_row;
end;
$$;

create or replace function app.open_session(p_company uuid, p_session uuid)
returns public.cash_sessions language plpgsql stable set search_path = '' as $$
declare
  v_row public.cash_sessions%rowtype;
begin
  select * into v_row from public.cash_sessions where id = p_session and company_id = p_company;
  if v_row.id is null or v_row.status <> 'abierta' then
    perform app.fail('CAJA_CERRADA', 'abrí la caja antes de vender');
  end if;
  return v_row;
end;
$$;

create or replace function app.customer_balance(p_company uuid, p_customer uuid)
returns numeric language sql stable set search_path = '' as $$
  select coalesce(sum(debit - credit), 0) from public.ledger_lines
   where company_id = p_company and customer_id = p_customer
     and account_id = app.account_id(p_company, 'cxc');
$$;

-- Inserta una línea, saca la mercadería y devuelve sus números.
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
  v_rx      uuid;
begin
  select * into v_pres from public.presentations
   where id = (l->>'presentation_id')::uuid and company_id = p_company and valid_to is null and sellable;
  if v_pres.id is null then
    perform app.fail('PRESENTACION_INVALIDA', coalesce(l->>'presentation_id', 'null'));
  end if;
  if v_qty is null or v_qty <= 0 or v_price is null or v_price < 0 then
    perform app.fail('LINEA_INVALIDA', p_line_no::text);
  end if;
  select * into v_prod from public.products where id = v_pres.product_id;
  if not v_pres.is_assorted and v_prod.kind <> 'servicio' and not exists (
       select 1 from public.product_variants
        where id = v_variant and product_id = v_prod.id and not archived) then
    perform app.fail('VARIANTE_INVALIDA', p_line_no::text);
  end if;
  if l->>'promotion_id' is not null then
    v_promo := app.check_promotion(p_company, (l->>'promotion_id')::uuid, v_prod.id, v_variant, v_pres.id, v_lot);
  end if;
  if v_prod.sale_condition = 'receta' then
    v_rx := app.sale_prescription(p_company, l->'prescription');
  end if;

  o_list_total := round(app.list_price(p_company, p_price_list, v_pres.id, v_variant, v_qty) * v_qty, 2);
  o_line_total := round(v_price * v_qty, 2);
  if o_line_total > o_list_total then
    perform app.fail('PRECIO_MAYOR_A_LISTA', p_line_no::text);
  end if;
  o_manual_discount := case when v_promo is null then o_list_total - o_line_total else 0 end;

  insert into public.sale_lines (id, sale_id, line_no, presentation_id, variant_id, lot_id, description,
                                 quantity, factor, list_price, unit_price, discount, line_total,
                                 promotion_id, scanned_code, entry_mode, prescription_id)
  values (v_line, p_sale, p_line_no, v_pres.id, v_variant, v_lot, v_prod.name || ' · ' || v_pres.name,
          v_qty, v_pres.factor, round(o_list_total / v_qty, 2), v_price, o_list_total - o_line_total,
          o_line_total, (l->>'promotion_id')::uuid, l->>'scanned_code',
          coalesce(l->>'entry_mode', 'manual'), v_rx);

  o_cost := app.sale_issue_line(p_company, p_sale, v_line, v_pres, v_prod, v_variant, v_lot,
                                v_qty * v_pres.factor, l->'components', p_from, p_to);
  update public.sale_lines set unit_cost = round(o_cost / (v_qty * v_pres.factor), 4) where id = v_line;
  -- Bajo costo solo con liquidación autorizada o aprobación del Dueño (LQ04).
  o_below_cost := v_promo is distinct from 'liquidacion' and o_line_total < round(o_cost, 2);
end;
$$;

create or replace function app.sale_prescription(p_company uuid, p_rx jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id uuid;
begin
  if p_rx is null or coalesce(trim(p_rx->>'doctor_name'), '') = ''
     or coalesce(trim(p_rx->>'doctor_license'), '') = '' or p_rx->>'issued_on' is null then
    perform app.fail('RECETA_REQUERIDA', 'médico, colegiado y fecha');
  end if;
  insert into public.prescriptions (company_id, doctor_name, doctor_license, patient_name, issued_on, photo_path)
  values (p_company, p_rx->>'doctor_name', p_rx->>'doctor_license', p_rx->>'patient_name',
          (p_rx->>'issued_on')::date, p_rx->>'photo_path')
  returning id into v_id;
  return v_id;
end;
$$;

-- Saca la mercadería de una línea. Caja surtida: por componentes.
create or replace function app.sale_issue_line(
  p_company uuid, p_sale uuid, p_line uuid, p_pres public.presentations, p_prod public.products,
  p_variant uuid, p_lot uuid, p_base_qty numeric, p_components jsonb, p_from uuid, p_to uuid)
returns numeric language plpgsql set search_path = '' as $$
declare
  c        jsonb;
  v_cost   numeric := 0;
  v_part   numeric;
  v_sum    numeric := 0;
  v_qty    numeric;
begin
  if p_prod.kind = 'servicio' then
    return 0;
  end if;
  if not p_pres.is_assorted then
    return app.issue_stock(p_company, p_variant, p_lot, p_from, p_to, p_base_qty, 'sale', p_sale, p_line);
  end if;
  for c in select value from jsonb_array_elements(coalesce(p_components, '[]'::jsonb)) loop
    v_qty := (c->>'base_qty')::numeric;
    if v_qty is null or v_qty <= 0 or not exists (
         select 1 from public.product_variants
          where id = (c->>'variant_id')::uuid and product_id = p_prod.id) then
      perform app.fail('SABOR_INVALIDO');
    end if;
    v_part := app.issue_stock(p_company, (c->>'variant_id')::uuid, (c->>'lot_id')::uuid,
                              p_from, p_to, v_qty, 'sale', p_sale, p_line);
    insert into public.sale_line_components (sale_line_id, variant_id, lot_id, base_qty, unit_cost)
    values (p_line, (c->>'variant_id')::uuid, (c->>'lot_id')::uuid, v_qty, round(v_part / v_qty, 4));
    v_cost := v_cost + v_part;
    v_sum := v_sum + v_qty;
  end loop;
  -- V01: la caja surtida debe sumar exactamente su capacidad.
  if v_sum <> p_base_qty then
    perform app.fail('CAJA_SURTIDA_INCOMPLETA', v_sum || ' de ' || p_base_qty);
  end if;
  return v_cost;
end;
$$;

-- Pagos y asiento de la venta. Devuelve lo cobrado.
create or replace function app.sale_post(p_company uuid, p_sale uuid, p_session public.cash_sessions,
                                         p_customer uuid, p_payments jsonb, p_total numeric, p_cost numeric)
returns numeric language plpgsql set search_path = '' as $$
declare
  p        jsonb;
  v_amount numeric;
  v_money  uuid;
  v_drawer uuid := (select money_account_id from public.cash_registers where id = p_session.register_id);
  v_paid   numeric := 0;
  v_vat    numeric := app.vat_included(p_company, p_total);
  v_lines  jsonb := '[]'::jsonb;
  v_ids    uuid[] := '{}';
  v_pay    uuid;
  v_entry  uuid;
begin
  for p in select value from jsonb_array_elements(coalesce(p_payments, '[]'::jsonb)) loop
    v_amount := round((p->>'amount')::numeric, 2);
    v_money := coalesce((p->>'money_account_id')::uuid, v_drawer);
    if v_amount is null or v_amount <= 0 then
      perform app.fail('PAGO_INVALIDO');
    end if;
    if coalesce(p->>'method', 'efectivo') = 'efectivo' and v_money <> v_drawer then
      perform app.fail('EFECTIVO_A_OTRA_CAJA');
    end if;
    insert into public.payments (company_id, direction, customer_id, money_account_id, cash_session_id,
                                 method, reference, amount, amount_allocated)
    values (p_company, 'entrante', p_customer, v_money, p_session.id, coalesce(p->>'method', 'efectivo'),
            p->>'reference', v_amount, v_amount)
    returning id into v_pay;
    insert into public.payment_allocations (payment_id, sale_id, amount) values (v_pay, p_sale, v_amount);
    v_ids := v_ids || v_pay;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account_id', app.money_ledger_account(p_company, v_money), 'debit', v_amount, 'money_account_id', v_money));
    v_paid := v_paid + v_amount;
  end loop;
  if v_paid > p_total then
    perform app.fail('PAGO_MAYOR_AL_TOTAL', 'el vuelto no se registra como pago');
  end if;
  v_lines := v_lines || jsonb_build_array(
    jsonb_build_object('account', 'cxc', 'debit', p_total - v_paid, 'customer_id', p_customer),
    jsonb_build_object('account', 'ventas', 'credit', p_total - v_vat),
    jsonb_build_object('account', 'iva_debito', 'credit', v_vat),
    jsonb_build_object('account', 'costo_ventas', 'debit', round(p_cost, 2)),
    jsonb_build_object('account', 'inventario', 'credit', round(p_cost, 2)));
  v_entry := app.post_ledger(p_company, app.gt_today(), 'Venta', 'sale', p_sale, v_lines);
  update public.payments set ledger_entry_id = v_entry where id = any (v_ids);
  update public.sales set ledger_entry_id = v_entry, vat = v_vat where id = p_sale;
  return v_paid;
end;
$$;

-- Descuento manual sobre el límite, venta bajo costo y crédito
-- excedido necesitan una aprobación hecha para ESTE intento.
create or replace function app.sale_check_approvals(
  p_company uuid, p_key uuid, p_core jsonb, p_approvals jsonb, p_list numeric, p_manual numeric,
  p_below boolean, p_credit_exceeded boolean, p_credit_amount numeric)
returns void language plpgsql stable set search_path = '' as $$
declare
  v_pct numeric := case when p_list > 0 then round(p_manual * 100 / p_list, 2) else 0 end;
begin
  if v_pct > 0 and not app.within_limit(p_company, 'descuento', null, v_pct) then
    perform app.assert_approved(p_company, (p_approvals->>'descuento')::uuid, 'descuento', p_key, p_core,
                                null, v_pct);
  end if;
  if p_below then
    perform app.assert_approved(p_company, (p_approvals->>'bajo_costo')::uuid, 'bajo_costo', p_key, p_core);
  end if;
  if p_credit_exceeded then
    perform app.assert_approved(p_company, (p_approvals->>'credito')::uuid, 'credito', p_key, p_core,
                                p_credit_amount);
  end if;
end;
$$;

-- =====================================================================
-- RPC: confirmar venta
-- p_payload = {
--   "cash_session_id", "customer_id"?, "location_id"?, "price_list_id"?,
--   "is_credit"?, "due_date"?, "expected_total"?,
--   "lines": [{"presentation_id","variant_id","lot_id"?,"quantity",
--              "unit_price","promotion_id"?,"scanned_code"?,"entry_mode"?,
--              "components"?: [{"variant_id","lot_id"?,"base_qty"}],
--              "prescription"?: {...}}],
--   "payments": [{"method","amount","money_account_id"?,"reference"?}],
--   "approvals"?: {"descuento": uuid, "bajo_costo": uuid, "credito": uuid}
-- }
-- =====================================================================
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

-- =====================================================================
-- RPC: anular venta (solo del turno abierto; después, es devolución).
-- =====================================================================
create or replace function public.void_sale(p_company uuid, p_sale uuid, p_reason text, p_approval uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_sale public.sales%rowtype;
begin
  perform app.require_permission(p_company, 'venta.anular');
  select * into v_sale from public.sales where id = p_sale and company_id = p_company for update;
  if v_sale.id is null or v_sale.status <> 'confirmada' then
    perform app.fail('VENTA_NO_ANULABLE');
  end if;
  if coalesce(trim(p_reason), '') = '' then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  if not exists (select 1 from public.cash_sessions where id = v_sale.cash_session_id and status = 'abierta') then
    perform app.fail('TURNO_CERRADO', 'la caja de esa venta ya cerró: registrá una devolución');
  end if;
  if exists (select 1 from public.payment_allocations a join public.payments p on p.id = a.payment_id
              where a.sale_id = p_sale and p.status = 'confirmado'
                and p.ledger_entry_id is distinct from v_sale.ledger_entry_id) then
    perform app.fail('VENTA_CON_ABONOS', 'anulá primero los abonos');
  end if;
  if not app.within_limit(p_company, 'anulacion', v_sale.total, null) then
    perform app.assert_approved(p_company, p_approval, 'anulacion', p_sale,
                                jsonb_build_object('sale_id', p_sale, 'reason', p_reason), v_sale.total);
  end if;

  perform app.reverse_stock(p_company, 'sale', p_sale, 'sale_void');
  if v_sale.ledger_entry_id is not null then
    perform app.reverse_entry(v_sale.ledger_entry_id, 'Anulación de venta ' || v_sale.number);
    update public.payments set status = 'anulado', voided_at = now(), void_reason = p_reason
     where ledger_entry_id = v_sale.ledger_entry_id;
  end if;
  update public.sales
     set status = 'anulada', voided_by = auth.uid(), voided_at = now(), void_reason = p_reason,
         approval_id = coalesce(p_approval, approval_id)
   where id = p_sale;
  -- Si ya tenía factura certificada, queda pendiente anularla en SAT.
  insert into public.fel_documents (company_id, kind, original_fel_id, receiver_nit, receiver_name, total)
  select p_company, 'ANULACION', f.id, f.receiver_nit, f.receiver_name, f.total
    from public.fel_documents f
   where f.sale_id = p_sale and f.status = 'certificado' and f.kind in ('FACT', 'FCAM', 'FPEQ');
  perform app.audit(p_company, 'venta.anular', 'sales', p_sale::text,
                    jsonb_build_object('status', 'confirmada'), jsonb_build_object('status', 'anulada'), p_reason);
end;
$$;

-- =====================================================================
-- Caja
-- =====================================================================

-- Quetzales: billetes y monedas válidos. {"200":2,"0.25":8}
create or replace function app.denominations_total(p_denoms jsonb)
returns numeric language plpgsql immutable set search_path = '' as $$
declare
  v_total numeric := 0;
  r record;
begin
  for r in select key, value from jsonb_each_text(coalesce(p_denoms, '{}'::jsonb)) loop
    if r.key not in ('200', '100', '50', '20', '10', '5', '1', '0.50', '0.25', '0.10', '0.05', '0.01')
       or r.value !~ '^[0-9]+$' then
      perform app.fail('DENOMINACION_INVALIDA', r.key);
    end if;
    v_total := v_total + r.key::numeric * r.value::numeric;
  end loop;
  return v_total;
end;
$$;

create or replace function app.session_expected(p_session uuid)
returns numeric language sql stable set search_path = '' as $$
  select s.opening_amount
       + coalesce((select sum(case p.direction when 'entrante' then p.amount else -p.amount end)
                     from public.payments p
                    where p.cash_session_id = s.id and p.method = 'efectivo' and p.status = 'confirmado'), 0)
       + coalesce((select sum(case m.kind when 'entrada' then m.amount else -m.amount end)
                     from public.cash_movements m where m.session_id = s.id), 0)
    from public.cash_sessions s where s.id = p_session;
$$;

create or replace function public.open_cash_session(p_company uuid, p_register uuid, p_denominations jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id    uuid;
  v_total numeric := app.denominations_total(p_denominations);
begin
  perform app.require_permission(p_company, 'caja.abrir');
  if not exists (select 1 from public.cash_registers where id = p_register and company_id = p_company and not archived) then
    perform app.fail('CAJA_INVALIDA');
  end if;
  begin
    insert into public.cash_sessions (company_id, register_id, opening_amount)
    values (p_company, p_register, v_total) returning id into v_id;
  exception when unique_violation then
    perform app.fail('CAJA_YA_ABIERTA');
  end;
  insert into public.cash_counts (session_id, kind, denominations, total)
  values (v_id, 'apertura', p_denominations, v_total);
  perform app.audit(p_company, 'caja.abrir', 'cash_sessions', v_id::text, null, jsonb_build_object('apertura', v_total));
  return v_id;
end;
$$;

-- Cierre a ciegas (A03): el cajero manda su conteo; el sistema le
-- responde lo esperado solo DESPUÉS de guardar el conteo.
create or replace function public.close_cash_session(p_company uuid, p_session uuid, p_denominations jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_counted  numeric := app.denominations_total(p_denominations);
  v_expected numeric;
begin
  perform app.require_permission(p_company, 'caja.cerrar');
  perform 1 from public.cash_sessions where id = p_session and company_id = p_company and status = 'abierta' for update;
  if not found then
    perform app.fail('CAJA_CERRADA');
  end if;
  v_expected := app.session_expected(p_session);
  insert into public.cash_counts (session_id, kind, denominations, total)
  values (p_session, 'cierre', p_denominations, v_counted);
  update public.cash_sessions
     set status = 'cerrada', closed_by = auth.uid(), closed_at = now(),
         expected_amount = v_expected, counted_amount = v_counted
   where id = p_session;
  perform app.audit(p_company, 'caja.cerrar', 'cash_sessions', p_session::text, null,
                    jsonb_build_object('esperado', v_expected, 'contado', v_counted));
  return jsonb_build_object('esperado', v_expected, 'contado', v_counted, 'diferencia', v_counted - v_expected);
end;
$$;

-- Cuadre (A05): lo hace otra persona. La diferencia va al libro.
create or replace function public.review_cash_session(p_company uuid, p_session uuid, p_approval uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_ses   public.cash_sessions%rowtype;
  v_money uuid;
begin
  perform app.require_permission(p_company, 'caja.cuadrar');
  select * into v_ses from public.cash_sessions where id = p_session and company_id = p_company for update;
  if v_ses.id is null or v_ses.status <> 'cerrada' then
    perform app.fail('CAJA_NO_CERRADA');
  end if;
  if v_ses.opened_by = auth.uid() or v_ses.closed_by = auth.uid() then
    perform app.fail('CUADRE_POR_OTRA_PERSONA');
  end if;
  if v_ses.difference <> 0 and not app.within_limit(p_company, 'diferencia_caja', abs(v_ses.difference), null) then
    perform app.assert_approved(p_company, p_approval, 'diferencia_caja', p_session,
                                jsonb_build_object('session_id', p_session, 'difference', v_ses.difference),
                                abs(v_ses.difference));
  end if;
  v_money := (select money_account_id from public.cash_registers where id = v_ses.register_id);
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
                    jsonb_build_object('diferencia', v_ses.difference));
end;
$$;

-- Entrada o salida de efectivo que no es venta (retiro a bóveda, pago chico).
-- p_payload = {"session_id","kind","amount","reason","account"?}
create or replace function public.register_cash_movement(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_ses      public.cash_sessions%rowtype;
  v_kind     text := p_payload->>'kind';
  v_amount   numeric := round((p_payload->>'amount')::numeric, 2);
  v_counter  uuid;
  v_money    uuid;
  v_entry    uuid;
  v_in       boolean;
begin
  perform app.require_permission(p_company, 'caja.movimiento');
  v_existing := app.idem_begin(p_company, p_key, 'cash_movement', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  v_ses := app.open_session(p_company, (p_payload->>'session_id')::uuid);
  if v_kind not in ('entrada', 'salida', 'retiro_boveda') or v_amount is null or v_amount <= 0
     or coalesce(trim(p_payload->>'reason'), '') = '' then
    perform app.fail('MOVIMIENTO_INVALIDO');
  end if;
  v_counter := app.account_id(p_company, coalesce(p_payload->>'account',
                 case v_kind when 'retiro_boveda' then 'boveda' when 'entrada' then 'aportes' else 'gastos_varios' end));
  v_money := (select money_account_id from public.cash_registers where id = v_ses.register_id);
  v_in := v_kind = 'entrada';
  v_entry := app.post_ledger(p_company, app.gt_today(), p_payload->>'reason', 'cash_movement', v_id,
    jsonb_build_array(
      jsonb_build_object('account_id', app.money_ledger_account(p_company, v_money), 'money_account_id', v_money,
                         'debit', case when v_in then v_amount else 0 end,
                         'credit', case when v_in then 0 else v_amount end),
      jsonb_build_object('account_id', v_counter,
                         'debit', case when v_in then 0 else v_amount end,
                         'credit', case when v_in then v_amount else 0 end)));
  insert into public.cash_movements (id, company_id, session_id, kind, amount, reason, counter_account_id,
                                     ledger_entry_id, idempotency_key)
  values (v_id, p_company, v_ses.id, v_kind, v_amount, p_payload->>'reason', v_counter, v_entry, p_key);
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'caja.movimiento', 'cash_movements', v_id::text, null, p_payload);
  return v_id;
end;
$$;
