-- =====================================================================
-- 61_faltantes_proveedor.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Resolver lo que se compró y no llegó, producto por producto:
--            el proveedor lo descuenta (baja la deuda y el resto queda como
--            saldo a favor), devuelve el dinero o se registra como pérdida.
--            También: usar el saldo a favor en otra compra del proveedor.
--
-- POR QUÉ EXISTE: Con el 60, lo que no llegaba solo podía ser pérdida, y al
--            crédito la deuda quedaba completa (dueño, 28-dic-2026;
--            docs/ESTUDIO_FALTANTES_POR_RUBRO.md, paso 1).
--
-- REGLAS:
--   - Solo compras en ruta (60). Un pedido sin compra se cierra como siempre.
--   - Permiso compra.anular (Dueño y Gerente). El Cajero solo revisa.
--   - El monto lo calcula la base: el costo de lo que falta con su parte del
--     IVA y del descuento de la compra. La pantalla no lo manda.
--   - 'descuento': Debe cuentas por pagar. Primero baja la deuda de esa
--     compra; lo que sobre queda a favor (supplier_credit_notes).
--   - 'dinero': entra a la cuenta que se elija y no puede pasar de lo pagado.
--     Al efectivo de una caja con turno abierto, solo quien abrió el turno.
--   - 'perdida': Debe pérdidas de inventario. No toca la deuda ni el IVA.
--   - Usar el saldo no mueve el libro: la deuda y el saldo ya están en la
--     misma cuenta del proveedor. Solo reparte entre documentos.
--   - Se puede deshacer con motivo mientras el saldo no se haya usado en otra
--     compra y el turno que recibió el dinero siga abierto.
--   - Anular la compra: antes hay que deshacer descuentos y devoluciones. Al
--     anular una compra que usó saldo a favor, el saldo vuelve.
--   - Si se vuelve a correr 24, 30 o 60, hay que correr este otra vez.
--   - Re-ejecutable. No cambia compras ni pagos existentes.
--
-- LÍMITE:    El reporte del contador (25/34) todavía no resta notas de crédito.
--
-- DEPENDE DE: 60_compra_en_ruta.sql. No necesita el 58 ni el 59.
-- PROBADO EN: tests/faltantes_proveedor.mjs
-- USADO EN:   services/erp/faltantesService.ts, rutaService.ts
-- =====================================================================

alter table public.purchase_order_lines
  add column if not exists qty_settled numeric(14,3) not null default 0 check (qty_settled >= 0);

alter table public.supplier_credit_notes drop constraint if exists supplier_credit_notes_kind_check;
alter table public.supplier_credit_notes add constraint supplier_credit_notes_kind_check
  check (kind in ('devolucion', 'descuento', 'bonificacion', 'canje', 'faltante'));

-- El dinero devuelto a un banco, o a efectivo sin turno abierto.
alter table public.money_movements drop constraint if exists money_movements_reason_check;
alter table public.money_movements add constraint money_movements_reason_check
  check (reason in ('cuadre_inicial', 'cargo_banco', 'gasto_operativo', 'aporte_dueno', 'retiro_dueno', 'intereses',
                    'faltante', 'sobrante', 'traslado', 'devolucion_proveedor'));

create table if not exists public.purchase_shortages (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id),
  order_id          uuid not null references public.purchase_orders(id),
  invoice_id        uuid not null references public.supplier_invoices(id),
  how               text not null check (how in ('descuento', 'dinero', 'perdida')),
  goods_value       numeric(14,2) not null check (goods_value >= 0),
  amount            numeric(14,2) not null check (amount >= 0),
  reason            text not null,
  fel_series        text,
  fel_number        text,
  credit_note_id    uuid references public.supplier_credit_notes(id),
  money_account_id  uuid references public.money_accounts(id),
  cash_session_id   uuid references public.cash_sessions(id),
  ledger_entry_id   uuid references public.ledger_entries(id),
  status            text not null default 'confirmada' check (status in ('confirmada', 'anulada')),
  created_by        uuid not null default auth.uid(),
  created_at        timestamptz not null default now(),
  voided_by         uuid,
  voided_at         timestamptz,
  void_reason       text
);
create index if not exists purchase_shortages_order_idx on public.purchase_shortages (order_id);
create index if not exists purchase_shortages_invoice_idx on public.purchase_shortages (invoice_id);
create index if not exists purchase_shortages_company_idx on public.purchase_shortages (company_id, created_at desc);

create table if not exists public.purchase_shortage_lines (
  shortage_id    uuid not null references public.purchase_shortages(id),
  order_line_id  uuid not null references public.purchase_order_lines(id),
  quantity       numeric(14,3) not null check (quantity > 0),
  value          numeric(14,2) not null check (value >= 0),
  primary key (shortage_id, order_line_id)
);
create index if not exists purchase_shortage_lines_line_idx on public.purchase_shortage_lines (order_line_id);

-- En qué compras se usó cada saldo a favor.
create table if not exists public.supplier_credit_applications (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references public.companies(id),
  credit_note_id  uuid not null references public.supplier_credit_notes(id),
  invoice_id      uuid not null references public.supplier_invoices(id),
  amount          numeric(14,2) not null check (amount > 0),
  status          text not null default 'confirmada' check (status in ('confirmada', 'anulada')),
  created_by      uuid not null default auth.uid(),
  created_at      timestamptz not null default now()
);
create index if not exists supplier_credit_applications_note_idx on public.supplier_credit_applications (credit_note_id);
create index if not exists supplier_credit_applications_invoice_idx on public.supplier_credit_applications (invoice_id);

-- Nadie las lee ni escribe directo: solo por las funciones de abajo.
alter table public.purchase_shortages enable row level security;
alter table public.purchase_shortage_lines enable row level security;
alter table public.supplier_credit_applications enable row level security;
revoke all on public.purchase_shortages, public.purchase_shortage_lines, public.supplier_credit_applications
  from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 60, más lo ya resuelto: deja de esperarse.
-- ---------------------------------------------------------------------
create or replace function app.route_pending_value(p_order uuid)
returns numeric language sql stable set search_path = '' as $$
  select coalesce((select sum(round(quantity * unit_cost, 2)) from public.purchase_order_lines where order_id = p_order), 0)
       - coalesce((select sum(round(rl.quantity * rl.unit_cost, 2))
                     from public.purchase_receipt_lines rl join public.purchase_receipts r on r.id = rl.receipt_id
                    where r.order_id = p_order and r.status = 'confirmada'), 0)
       - coalesce((select sum(goods_value) from public.purchase_shortages
                    where order_id = p_order and status = 'confirmada'), 0);
$$;

-- 30, más lo resuelto: con el resto adentro, el pedido queda completo.
create or replace function app.refresh_order_status()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_any boolean;
  v_all boolean;
begin
  select bool_or(qty_received > 0), bool_and(qty_received + qty_settled >= quantity)
    into v_any, v_all
    from public.purchase_order_lines where order_id = new.order_id and not is_bonus;
  update public.purchase_orders
     set status = case when v_all then 'recibida' when v_any then 'recibida_parcial' else 'confirmada' end
   where id = new.order_id and status in ('confirmada', 'recibida_parcial', 'recibida');
  return null;
end;
$$;

-- Lo que ya se resolvió no se recibe: habría que deshacerlo antes.
create or replace function app.check_line_settled()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.qty_settled > 0 and new.qty_received + new.qty_settled > new.quantity then
    perform app.fail('LLEGO_DE_MAS', new.id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists purchase_order_lines_settled on public.purchase_order_lines;
create trigger purchase_order_lines_settled before update of qty_received, qty_settled on public.purchase_order_lines
  for each row execute function app.check_line_settled();

-- ---------------------------------------------------------------------
-- El dinero devuelto entra a la caja (turno abierto) o a la cuenta.
-- p_in = false: sale otra vez, al deshacer.
-- ---------------------------------------------------------------------
create or replace function app.shortage_money_move(p_company uuid, p_money uuid, p_session uuid, p_entry uuid,
                                                   p_amount numeric, p_in boolean, p_text text)
returns void language plpgsql set search_path = '' as $$
begin
  if p_session is not null then
    insert into public.cash_movements (company_id, session_id, kind, amount, reason, counter_account_id, ledger_entry_id)
    values (p_company, p_session, case when p_in then 'entrada' else 'salida' end, p_amount, p_text,
            app.account_id(p_company, 'recepciones_por_facturar'), p_entry);
  else
    insert into public.money_movements (company_id, money_account_id, reason, direction, amount, note, ledger_entry_id)
    values (p_company, p_money, 'devolucion_proveedor', case when p_in then 'entra' else 'sale' end, p_amount, p_text, p_entry);
  end if;
end;
$$;

-- Turno donde entra el efectivo (null: banco, o efectivo sin turno). Queda bloqueado hasta el final.
create or replace function app.shortage_session(p_company uuid, p_money uuid)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_kind text;
  v_ses  public.cash_sessions%rowtype;
begin
  select kind into v_kind from public.money_accounts where id = p_money and company_id = p_company and not archived;
  if v_kind is null or v_kind not in ('efectivo', 'banco') then
    perform app.fail('CUENTA_INVALIDA', 'elija a qué cuenta entra el dinero');
  end if;
  if v_kind = 'banco' then
    return null;
  end if;
  select s.* into v_ses from public.cash_sessions s join public.cash_registers r on r.id = s.register_id
   where s.company_id = p_company and r.money_account_id = p_money and s.status = 'abierta'
   order by (s.opened_by = auth.uid()) desc, s.opened_at desc limit 1 for update of s;
  if v_ses.id is null then
    return null;
  end if;
  if v_ses.opened_by is distinct from auth.uid() then
    perform app.fail('CAJA_DE_OTRO', 'devolucion');
  end if;
  return v_ses.id;
end;
$$;

-- ---------------------------------------------------------------------
-- Lo que vale lo que falta. Devuelve {"valor","iva","monto"}.
-- ---------------------------------------------------------------------
create or replace function app.shortage_amounts(p_order public.purchase_orders, p_value numeric)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_doc   public.supplier_invoices%rowtype;
  v_goods numeric;
  v_prior numeric;
  v_total numeric;
begin
  select * into v_doc from public.supplier_invoices where id = p_order.paid_invoice_id;
  select coalesce(sum(round(quantity * unit_cost, 2)), 0) into v_goods
    from public.purchase_order_lines where order_id = p_order.id;
  -- Los redondeos de varias partes no pasan del total de la compra.
  select coalesce(sum(amount), 0) into v_prior from public.purchase_shortages
   where invoice_id = v_doc.id and status = 'confirmada' and how <> 'perdida';
  if v_goods <= 0 or p_value <= 0 then
    return jsonb_build_object('valor', p_value, 'iva', 0, 'monto', 0);
  end if;
  v_total := least(round(p_value * v_doc.total / v_goods, 2), v_doc.total - v_prior);
  return jsonb_build_object('valor', p_value, 'iva', least(round(p_value * v_doc.vat / v_goods, 2), v_total), 'monto', v_total);
end;
$$;

-- Valida las líneas, las marca como resueltas y devuelve su valor al costo.
create or replace function app.shortage_lines(p_order uuid, p_shortage uuid, p_lines jsonb)
returns numeric language plpgsql set search_path = '' as $$
declare
  l       record;
  v_line  public.purchase_order_lines%rowtype;
  v_left  numeric;
  v_val   numeric;
  v_total numeric := 0;
begin
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    perform app.fail('FALTANTE_VACIO');
  end if;
  for l in select app.try_uuid(value->>'order_line_id') as id, value->>'quantity' as q,
                  count(*) over (partition by value->>'order_line_id') as veces
             from jsonb_array_elements(p_lines) order by 1 loop
    select * into v_line from public.purchase_order_lines where id = l.id and order_id = p_order;
    if v_line.id is null or l.veces > 1 or coalesce(l.q, '') !~ '^[0-9]{1,9}(\.[0-9]{1,3})?$' then
      perform app.fail('LINEA_PEDIDO_INVALIDA', coalesce(l.id::text, ''));
    end if;
    v_left := v_line.quantity - v_line.qty_received - v_line.qty_settled;
    if l.q::numeric <= 0 or l.q::numeric > v_left then
      perform app.fail('FALTANTE_DE_MAS', l.id::text);
    end if;
    -- Lo último de una línea se lleva sus centavos, para que cierre en cero.
    v_val := case when l.q::numeric = v_left
      then round(v_line.quantity * v_line.unit_cost, 2)
         - coalesce((select sum(round(rl.quantity * rl.unit_cost, 2)) from public.purchase_receipt_lines rl
                       join public.purchase_receipts r on r.id = rl.receipt_id and r.status = 'confirmada'
                      where rl.order_line_id = v_line.id), 0)
         - coalesce((select sum(sl.value) from public.purchase_shortage_lines sl
                       join public.purchase_shortages s on s.id = sl.shortage_id and s.status = 'confirmada'
                      where sl.order_line_id = v_line.id), 0)
      else round(l.q::numeric * v_line.unit_cost, 2) end;
    v_val := greatest(v_val, 0);
    insert into public.purchase_shortage_lines (shortage_id, order_line_id, quantity, value)
    values (p_shortage, v_line.id, l.q::numeric, v_val);
    update public.purchase_order_lines set qty_settled = qty_settled + l.q::numeric where id = v_line.id;
    v_total := v_total + v_val;
  end loop;
  return v_total;
end;
$$;

-- El proveedor lo descuenta: baja la deuda de la compra y el resto queda a favor.
create or replace function app.shortage_credit(p_company uuid, p_doc public.supplier_invoices, p_amount numeric,
                                               p_reason text, p_series text, p_number text)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id   uuid := gen_random_uuid();
  v_here numeric := least(p_amount, p_doc.total - p_doc.amount_paid);
begin
  insert into public.supplier_credit_notes (id, company_id, supplier_id, invoice_id, kind, fel_series, fel_number,
                                            status, amount, amount_applied, reason)
  values (v_id, p_company, p_doc.supplier_id, p_doc.id, 'faltante', p_series, p_number, 'confirmada', p_amount, v_here, p_reason);
  if v_here > 0 then
    insert into public.supplier_credit_applications (company_id, credit_note_id, invoice_id, amount)
    values (p_company, v_id, p_doc.id, v_here);
    update public.supplier_invoices
       set amount_paid = amount_paid + v_here,
           payment_status = case when amount_paid + v_here = total then 'pagada' else 'parcial' end
     where id = p_doc.id;
  end if;
  return v_id;
end;
$$;

-- =====================================================================
-- Resolver lo que falta. Devuelve el id de lo resuelto.
-- p_payload = {"order_id","how":"descuento"|"dinero"|"perdida","reason",
--   "lines":[{"order_line_id","quantity"}],
--   "money_account_id"? (dinero), "fel_series"?, "fel_number"? (nota de crédito)}
-- =====================================================================
create or replace function public.settle_purchase_shortage(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_how      text := coalesce(p_payload->>'how', '');
  v_reason   text := trim(coalesce(p_payload->>'reason', ''));
  v_series   text := nullif(upper(trim(coalesce(p_payload->>'fel_series', ''))), '');
  v_number   text := nullif(trim(coalesce(p_payload->>'fel_number', '')), '');
  v_order    public.purchase_orders%rowtype;
  v_doc      public.supplier_invoices%rowtype;
  v_money    uuid;
  v_session  uuid;
  v_calc     jsonb;
  v_value    numeric;
  v_vat      numeric;
  v_amount   numeric;
  v_diff     numeric;
  v_note     uuid;
  v_entry    uuid;
  v_text     text;
begin
  perform app.require_permission(p_company, 'compra.anular');
  v_existing := app.idem_begin(p_company, p_key, 'purchase_shortage', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  if v_how not in ('descuento', 'dinero', 'perdida') then
    perform app.fail('FALTANTE_INVALIDO');
  end if;
  if char_length(v_reason) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explique qué pasó');
  end if;
  if char_length(coalesce(v_series, '')) > 40 or char_length(coalesce(v_number, '')) > 60 then
    perform app.fail('DOCUMENTO_INVALIDO', 'número de nota muy largo');
  end if;
  perform app.assert_period_open(p_company, app.gt_today());

  -- Primero la compra y después el pedido, igual que al revisar y al anular.
  select i.* into v_doc from public.supplier_invoices i join public.purchase_orders o on o.paid_invoice_id = i.id
   where o.id = app.try_uuid(p_payload->>'order_id') and o.company_id = p_company for update of i;
  select * into v_order from public.purchase_orders
   where id = app.try_uuid(p_payload->>'order_id') and company_id = p_company for update;
  if v_order.id is null or v_doc.id is null then
    perform app.fail('PEDIDO_INVALIDO');
  end if;
  if v_order.status not in ('confirmada', 'recibida_parcial') or v_doc.status <> 'confirmada' then
    perform app.fail('ENTREGA_CERRADA', v_order.number);
  end if;

  if v_how = 'dinero' then
    v_money := app.try_uuid(p_payload->>'money_account_id');
    v_session := app.shortage_session(p_company, v_money);
  end if;
  insert into public.purchase_shortages (id, company_id, order_id, invoice_id, how, goods_value, amount, reason,
                                         fel_series, fel_number, money_account_id, cash_session_id)
  values (v_id, p_company, v_order.id, v_doc.id, v_how, 0, 0, v_reason, v_series, v_number, v_money, v_session);
  v_value := app.shortage_lines(v_order.id, v_id, p_payload->'lines');
  v_calc := app.shortage_amounts(v_order, v_value);
  v_amount := case when v_how = 'perdida' then v_value else (v_calc->>'monto')::numeric end;
  v_vat := (v_calc->>'iva')::numeric;
  v_text := 'No llegó de la compra ' || v_order.number;

  if v_how <> 'perdida' and v_amount <= 0 then
    perform app.fail('FALTANTE_SIN_VALOR');
  end if;
  if v_how = 'dinero' and v_amount > v_doc.amount_paid - coalesce((
       select sum(amount) from public.purchase_shortages
        where invoice_id = v_doc.id and status = 'confirmada' and how = 'dinero' and id <> v_id), 0) then
    perform app.fail('DEVOLUCION_MAYOR_A_LO_PAGADO', v_doc.amount_paid::text);
  end if;

  if v_how = 'perdida' then
    v_entry := app.post_ledger(p_company, app.gt_today(), v_text, 'route_purchase_fix', v_doc.id, jsonb_build_array(
      jsonb_build_object('account', 'perdidas_inventario', 'debit', v_value),
      jsonb_build_object('account', 'recepciones_por_facturar', 'credit', v_value, 'supplier_id', v_doc.supplier_id)));
  else
    -- Lo que devuelve, menos el IVA y el costo de lo que falta: la parte del descuento de la compra.
    v_diff := v_amount - v_vat - v_value;
    v_entry := app.post_ledger(p_company, app.gt_today(), v_text, 'purchase_shortage', v_id, jsonb_build_array(
      case when v_how = 'descuento'
        then jsonb_build_object('account', 'cxp', 'debit', v_amount, 'supplier_id', v_doc.supplier_id)
        else jsonb_build_object('account_id', app.money_ledger_account(p_company, v_money),
                                'money_account_id', v_money, 'debit', v_amount) end,
      jsonb_build_object('account', 'recepciones_por_facturar', 'credit', v_value, 'supplier_id', v_doc.supplier_id),
      jsonb_build_object('account', 'iva_credito', 'credit', v_vat),
      jsonb_build_object('account', 'diferencia_compras', 'debit', greatest(-v_diff, 0), 'credit', greatest(v_diff, 0))));
  end if;
  if v_how = 'descuento' then
    v_note := app.shortage_credit(p_company, v_doc, v_amount, v_reason, v_series, v_number);
    update public.supplier_credit_notes set ledger_entry_id = v_entry where id = v_note;
  elsif v_how = 'dinero' then
    perform app.shortage_money_move(p_company, v_money, v_session, v_entry, v_amount, true,
                                    'Devolución de proveedor, compra ' || v_order.number);
  end if;
  update public.purchase_shortages
     set goods_value = v_value, amount = v_amount, credit_note_id = v_note, ledger_entry_id = v_entry
   where id = v_id;

  -- Sin nada más por llegar, la entrega se cierra y no deja centavos sueltos.
  if not exists (select 1 from public.purchase_order_lines
                  where order_id = v_order.id and qty_received + qty_settled < quantity) then
    perform app.settle_route(v_order, 'diferencia_compras', 'Redondeo de la compra');
    update public.purchase_orders set status = 'cerrada', closed_by = auth.uid(), closed_at = now(), close_reason = v_reason
     where id = v_order.id;
  end if;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'compra.faltante', 'purchase_shortages', v_id::text, null,
    p_payload || jsonb_build_object('monto', v_amount), v_reason);
  return v_id;
end;
$$;

-- =====================================================================
-- Deshacer: lo que faltaba vuelve a Por recibir. Devuelve el pedido.
-- =====================================================================
create or replace function public.void_purchase_shortage(p_company uuid, p_shortage uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
  v_s      public.purchase_shortages%rowtype;
  v_note   public.supplier_credit_notes%rowtype;
  v_here   numeric;
  v_undo   uuid;
  v_fix    record;
begin
  perform app.require_permission(p_company, 'compra.anular');
  if char_length(v_reason) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explique por qué se deshace');
  end if;
  perform 1 from public.supplier_invoices where company_id = p_company
     and id = (select invoice_id from public.purchase_shortages where id = p_shortage and company_id = p_company) for update;
  perform 1 from public.purchase_orders where company_id = p_company
     and id = (select order_id from public.purchase_shortages where id = p_shortage and company_id = p_company) for update;
  select * into v_s from public.purchase_shortages where id = p_shortage and company_id = p_company for update;
  if v_s.id is null then
    perform app.fail('FALTANTE_INVALIDO');
  end if;
  if v_s.status = 'anulada' then
    perform app.fail('FALTANTE_YA_DESHECHO');
  end if;

  if v_s.credit_note_id is not null then
    select * into v_note from public.supplier_credit_notes where id = v_s.credit_note_id for update;
    select coalesce(sum(amount), 0) into v_here from public.supplier_credit_applications
     where credit_note_id = v_note.id and invoice_id = v_s.invoice_id and status = 'confirmada';
    if v_note.amount_applied <> v_here then
      perform app.fail('SALDO_YA_USADO');
    end if;
    update public.supplier_credit_applications set status = 'anulada' where credit_note_id = v_note.id and status = 'confirmada';
    update public.supplier_credit_notes set status = 'anulada', amount_applied = 0 where id = v_note.id;
    update public.supplier_invoices
       set amount_paid = amount_paid - v_here,
           payment_status = case when amount_paid - v_here = 0 then 'pendiente' when amount_paid - v_here = total then 'pagada' else 'parcial' end
     where id = v_s.invoice_id;
  end if;
  if v_s.cash_session_id is not null then
    perform 1 from public.cash_sessions where id = v_s.cash_session_id and status = 'abierta' for update;
    if not found then
      perform app.fail('TURNO_CERRADO', 'el dinero entró a una caja que ya cerró');
    end if;
  end if;
  if v_s.ledger_entry_id is not null then
    v_undo := app.reverse_entry_on(v_s.ledger_entry_id, app.gt_today(), 'Se deshizo el faltante — ' || v_reason);
  end if;
  if v_s.how = 'dinero' then
    perform app.shortage_money_move(p_company, v_s.money_account_id, v_s.cash_session_id, v_undo, v_s.amount, false,
                                    'Se deshizo una devolución de proveedor');
  end if;
  update public.purchase_shortages set status = 'anulada', voided_by = auth.uid(), voided_at = now(), void_reason = v_reason
   where id = v_s.id;

  -- Los centavos o la pérdida del cierre: el pedido se abre otra vez con todo lo que falta.
  for v_fix in
    select e.id from public.ledger_entries e
     where e.company_id = p_company and e.document_type = 'route_purchase_fix' and e.document_id = v_s.invoice_id
       and e.reverses_id is null and not exists (select 1 from public.ledger_entries r where r.reverses_id = e.id)
       and not exists (select 1 from public.purchase_shortages s where s.ledger_entry_id = e.id and s.status = 'confirmada')
  loop
    perform app.reverse_entry_on(v_fix.id, app.gt_today(), 'La entrega se abrió otra vez');
  end loop;
  update public.purchase_order_lines ol set qty_settled = ol.qty_settled - sl.quantity
    from public.purchase_shortage_lines sl where sl.shortage_id = v_s.id and sl.order_line_id = ol.id;
  update public.purchase_orders o
     set status = case when exists (select 1 from public.purchase_order_lines where order_id = o.id and qty_received > 0)
                       then 'recibida_parcial' else 'confirmada' end,
         closed_by = null, closed_at = null, close_reason = null
   where o.id = v_s.order_id;
  perform app.audit(p_company, 'compra.deshacer_faltante', 'purchase_shortages', v_s.id::text,
    jsonb_build_object('como', v_s.how, 'monto', v_s.amount), jsonb_build_object('status', 'anulada'), v_reason);
  return v_s.order_id;
end;
$$;

-- =====================================================================
-- Usar el saldo a favor en una compra al crédito del mismo proveedor, del
-- más antiguo al más nuevo. Devuelve la compra.
-- p_payload = {"invoice_id","amount"}
-- =====================================================================
create or replace function public.apply_supplier_credit(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_doc      public.supplier_invoices%rowtype;
  v_left     numeric;
  v_part     numeric;
  n          record;
begin
  perform app.require_payer(p_company);
  v_existing := app.idem_begin(p_company, p_key, 'supplier_credit', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  if coalesce(p_payload->>'amount', '') !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' then
    perform app.fail('PAGO_INVALIDO');
  end if;
  v_left := (p_payload->>'amount')::numeric;
  select * into v_doc from public.supplier_invoices
   where id = app.try_uuid(p_payload->>'invoice_id') and company_id = p_company and status = 'confirmada' for update;
  if v_doc.id is null then
    perform app.fail('DOCUMENTO_INVALIDO');
  end if;
  if v_left <= 0 or v_left > v_doc.total - v_doc.amount_paid then
    perform app.fail('PAGO_MAYOR_A_LA_DEUDA', (v_doc.total - v_doc.amount_paid)::text);
  end if;
  for n in select id, amount - amount_applied as libre from public.supplier_credit_notes
            where company_id = p_company and supplier_id = v_doc.supplier_id and status = 'confirmada' and amount_applied < amount
            order by created_at, id for update loop
    exit when v_left <= 0;
    v_part := least(v_left, n.libre);
    insert into public.supplier_credit_applications (company_id, credit_note_id, invoice_id, amount)
    values (p_company, n.id, v_doc.id, v_part);
    update public.supplier_credit_notes set amount_applied = amount_applied + v_part where id = n.id;
    v_left := v_left - v_part;
  end loop;
  if v_left > 0 then
    perform app.fail('SALDO_INSUFICIENTE_PROVEEDOR', v_left::text);
  end if;
  update public.supplier_invoices
     set amount_paid = amount_paid + (p_payload->>'amount')::numeric,
         payment_status = case when amount_paid + (p_payload->>'amount')::numeric = total then 'pagada' else 'parcial' end
   where id = v_doc.id;
  perform app.idem_finish(p_company, p_key, v_doc.id);
  perform app.audit(p_company, 'compra.usar_saldo', 'supplier_invoices', v_doc.id::text, null, p_payload);
  return v_doc.id;
end;
$$;

-- =====================================================================
-- Al anular una compra: no si tiene dinero devuelto; la pérdida se revierte
-- con la compra (60) y el saldo a favor que usó vuelve a estar disponible.
-- =====================================================================
create or replace function app.void_invoice_credits()
returns trigger language plpgsql set search_path = '' as $$
declare
  a record;
begin
  if exists (select 1 from public.purchase_shortages where invoice_id = new.id and status = 'confirmada' and how <> 'perdida') then
    perform app.fail('COMPRA_CON_NOTAS', 'faltantes resueltos');
  end if;
  update public.purchase_shortages set status = 'anulada', voided_by = auth.uid(), voided_at = now(), void_reason = new.void_reason
   where invoice_id = new.id and status = 'confirmada';
  for a in select id, credit_note_id, amount from public.supplier_credit_applications
            where invoice_id = new.id and status = 'confirmada' order by credit_note_id loop
    update public.supplier_credit_notes set amount_applied = amount_applied - a.amount where id = a.credit_note_id;
    update public.supplier_credit_applications set status = 'anulada' where id = a.id;
  end loop;
  return null;
end;
$$;
drop trigger if exists supplier_invoices_void_credits on public.supplier_invoices;
create trigger supplier_invoices_void_credits after update of status on public.supplier_invoices
  for each row when (new.status = 'anulada' and old.status <> 'anulada') execute function app.void_invoice_credits();

-- Un pago no se anula si el proveedor ya devolvió parte de ese dinero.
create or replace function app.check_refund_covered()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.amount_paid < coalesce((select sum(amount) from public.purchase_shortages
                                  where invoice_id = new.id and status = 'confirmada' and how = 'dinero'), 0) then
    perform app.fail('PAGO_CON_DEVOLUCION');
  end if;
  return new;
end;
$$;
drop trigger if exists supplier_invoices_refund_covered on public.supplier_invoices;
create trigger supplier_invoices_refund_covered before update of amount_paid on public.supplier_invoices
  for each row when (new.amount_paid < old.amount_paid and new.status = 'confirmada') execute function app.check_refund_covered();

-- =====================================================================
-- Faltantes resueltos y saldo a favor, por proveedor (solo lectura).
-- =====================================================================
create or replace function public.supplier_shortages(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (app.is_company_owner(p_company) or app.has_permission(p_company, 'pago.registrar')
          or app.has_permission(p_company, 'compra.anular')) then
    perform app.fail('SIN_PERMISO', 'compra.anular');
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', s.id, 'pedido', o.number, 'proveedor_id', o.supplier_id, 'como', s.how, 'monto', s.amount,
             'disponible', case when s.status = 'confirmada' then coalesce(n.amount - n.amount_applied, 0) else 0 end,
             'nota', nullif(concat_ws('-', s.fel_series, s.fel_number), ''), 'motivo', s.reason,
             'fecha', (s.created_at at time zone 'America/Guatemala')::date, 'anulado', s.status = 'anulada',
             'cuenta', m.name, 'resolvio', (select u.full_name from public.user_profiles u where u.id = s.created_by),
             'se_puede_deshacer', s.status = 'confirmada'
               and (s.cash_session_id is null or c.status = 'abierta')
               and (n.id is null or n.amount_applied = coalesce((
                 select sum(a.amount) from public.supplier_credit_applications a
                  where a.credit_note_id = n.id and a.invoice_id = s.invoice_id and a.status = 'confirmada'), 0)))
           order by s.created_at desc)
      from public.purchase_shortages s
      join public.purchase_orders o on o.id = s.order_id
      left join public.supplier_credit_notes n on n.id = s.credit_note_id
      left join public.money_accounts m on m.id = s.money_account_id
      left join public.cash_sessions c on c.id = s.cash_session_id
     where s.company_id = p_company), '[]'::jsonb);
end;
$$;

-- 60, más lo resuelto de cada línea: con esto la app sabe que ya puede resolver faltantes.
create or replace function public.purchase_order_tracking(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_names boolean;
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'pedidos');
  end if;
  v_names := app.has_permission(p_company, 'compra.revisar') or app.has_permission(p_company, 'compra.recibir')
          or app.has_permission(p_company, 'compra.pedir') or app.has_permission(p_company, 'compra.facturar');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'pedido_id', o.id, 'estado', o.status, 'compra_id', i.id, 'tipo', i.doc_kind, 'serie', i.fel_series, 'numero', i.fel_number,
             'total', i.total, 'pagado', i.amount_paid,
             'devuelto', coalesce((select sum(s.amount) from public.purchase_shortages s
                                    where s.invoice_id = i.id and s.status = 'confirmada' and s.how = 'dinero'), 0),
             'resueltas', coalesce((select jsonb_object_agg(ol.id, ol.qty_settled) from public.purchase_order_lines ol
                                     where ol.order_id = o.id and ol.qty_settled > 0), '{}'::jsonb),
             'compro', case when v_names then (select u.full_name from public.user_profiles u where u.id = o.created_by) end,
             'revisaron', case when v_names then (
               select string_agg(distinct u.full_name, ', ')
                 from public.purchase_receipts r join public.user_profiles u on u.id = r.confirmed_by
                where r.order_id = o.id and r.status = 'confirmada') end))
      from (select id, status, paid_invoice_id, created_by from public.purchase_orders
             where company_id = p_company and status <> 'borrador' order by created_at desc limit 500) o
      left join public.supplier_invoices i on i.id = o.paid_invoice_id), '[]'::jsonb);
end;
$$;

revoke all on function app.check_line_settled() from public, anon, authenticated;
revoke all on function app.shortage_money_move(uuid, uuid, uuid, uuid, numeric, boolean, text) from public, anon, authenticated;
revoke all on function app.shortage_session(uuid, uuid) from public, anon, authenticated;
revoke all on function app.shortage_amounts(public.purchase_orders, numeric) from public, anon, authenticated;
revoke all on function app.shortage_lines(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function app.shortage_credit(uuid, public.supplier_invoices, numeric, text, text, text) from public, anon, authenticated;
revoke all on function app.void_invoice_credits() from public, anon, authenticated;
revoke all on function app.check_refund_covered() from public, anon, authenticated;
revoke execute on function public.settle_purchase_shortage(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.void_purchase_shortage(uuid, uuid, text) from public, anon;
revoke execute on function public.apply_supplier_credit(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.supplier_shortages(uuid) from public, anon;
grant execute on function public.settle_purchase_shortage(uuid, uuid, jsonb) to authenticated;
grant execute on function public.void_purchase_shortage(uuid, uuid, text) to authenticated;
grant execute on function public.apply_supplier_credit(uuid, uuid, jsonb) to authenticated;
grant execute on function public.supplier_shortages(uuid) to authenticated;

notify pgrst, 'reload schema';
