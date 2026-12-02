-- =====================================================================
-- 09_motor.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Funciones internas (esquema app) que usan todos los
--            documentos: permisos, límites, numeración, periodos,
--            idempotencia, autorizaciones, bitácora, Kardex y libro.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3. Una sola implementación de
--            cada regla dura; los RPC de 10_documentos.sql solo las
--            combinan. Nada aquí es invocable desde la API de Supabase.
--
-- DEPENDE DE: 01 a 08.
-- USADO EN:   10_documentos.sql, 11_seguridad.sql, 12_arranque.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Errores: siempre "CODIGO: detalle" para que la app traduzca el código
-- a un mensaje en español de Guatemala.
-- ---------------------------------------------------------------------
create or replace function app.fail(p_code text, p_detail text default '')
returns void language plpgsql set search_path = '' as $$
begin
  raise exception '%: %', p_code, p_detail using errcode = 'P0001';
end;
$$;

-- =====================================================================
-- Permisos
-- security definer: las políticas RLS los llaman y no deben depender
-- de las propias políticas (evita recursión).
-- =====================================================================
create or replace function app.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_owner from public.user_profiles p where p.id = auth.uid()), false);
$$;

create or replace function app.is_member(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_owner() or exists (
    select 1 from public.company_members m
     where m.company_id = p_company and m.user_id = auth.uid() and m.active
       and (m.valid_until is null or m.valid_until > now()));
$$;

create or replace function app.has_permission(p_company uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_owner() or exists (
    select 1
      from public.company_members m
      join public.role_permissions rp on rp.role_code = m.role_code
     where m.company_id = p_company and m.user_id = auth.uid() and m.active
       and (m.valid_until is null or m.valid_until > now())
       and rp.permission_code = p_permission);
$$;

create or replace function app.require_permission(p_company uuid, p_permission text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not app.has_permission(p_company, p_permission) then
    perform app.fail('SIN_PERMISO', p_permission);
  end if;
end;
$$;

-- Límite del usuario en la empresa: el mayor de sus roles.
-- null = sin límite (Dueño).
create or replace function app.limit_value(p_company uuid, p_key text, p_user uuid default auth.uid())
returns numeric language sql stable security definer set search_path = '' as $$
  select case
    when coalesce((select is_owner from public.user_profiles where id = p_user), false) then null
    else coalesce((
      select max(rl.value)
        from public.role_limits rl
        join public.company_members m
          on m.company_id = rl.company_id and m.role_code = rl.role_code
       where rl.company_id = p_company and rl.limit_key = p_key
         and m.user_id = p_user and m.active
         and (m.valid_until is null or m.valid_until > now())), 0)
  end;
$$;

-- =====================================================================
-- Utilidades de datos
-- =====================================================================
create or replace function app.payload_hash(p_payload jsonb)
returns text language sql immutable set search_path = '' as $$
  -- jsonb ya normaliza el orden de las llaves: misma información, misma huella.
  select encode(sha256(convert_to(coalesce(p_payload, 'null'::jsonb)::text, 'UTF8')), 'hex');
$$;

create or replace function app.account_id(p_company uuid, p_key text)
returns uuid language plpgsql stable set search_path = '' as $$
declare
  v_id uuid;
begin
  select id into v_id from public.ledger_accounts where company_id = p_company and system_key = p_key;
  if v_id is null then
    perform app.fail('CUENTA_NO_CONFIGURADA', p_key);
  end if;
  return v_id;
end;
$$;

create or replace function app.system_location(p_company uuid, p_key text)
returns uuid language plpgsql stable set search_path = '' as $$
declare
  v_id uuid;
begin
  select id into v_id from public.locations where company_id = p_company and system_key = p_key;
  if v_id is null then
    perform app.fail('UBICACION_NO_CONFIGURADA', p_key);
  end if;
  return v_id;
end;
$$;

create or replace function app.location_kind(p_company uuid, p_location uuid)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_kind text;
begin
  select kind into v_kind from public.locations
   where id = p_location and company_id = p_company and not archived;
  if v_kind is null then
    perform app.fail('UBICACION_INVALIDA', coalesce(p_location::text, 'null'));
  end if;
  return v_kind;
end;
$$;

-- Ubicaciones cuyo contenido es de la empresa y tiene valor en libros.
create or replace function app.is_valued(p_kind text)
returns boolean language sql immutable set search_path = '' as $$
  select p_kind in ('interna', 'cuarentena');
$$;

-- IVA incluido en un total con IVA (Guatemala 12 %). Pequeño
-- contribuyente y régimen sin definir: 0 (estudio §11).
create or replace function app.vat_included(p_company uuid, p_total numeric)
returns numeric language sql stable set search_path = '' as $$
  select case (select vat_regime from public.companies where id = p_company)
    when 'general' then round(p_total * 12 / 112, 2)
    else 0
  end;
$$;

-- =====================================================================
-- Periodos y numeración
-- =====================================================================
create or replace function app.assert_period_open(p_company uuid, p_date date)
returns void language plpgsql stable set search_path = '' as $$
begin
  if exists (select 1 from public.periods
              where company_id = p_company and status = 'cerrado'
                and year = extract(year from p_date) and month = extract(month from p_date)) then
    perform app.fail('PERIODO_CERRADO', to_char(p_date, 'YYYY-MM'));
  end if;
end;
$$;

-- La fila de la secuencia queda bloqueada hasta el final de la
-- transacción: dos ventas a la vez nunca reciben el mismo número, y si
-- la venta falla el número no se pierde (no quedan huecos).
create or replace function app.next_number(p_company uuid, p_doc_type text)
returns text language plpgsql set search_path = '' as $$
declare
  v_value bigint;
begin
  insert into public.document_sequences (company_id, doc_type) values (p_company, p_doc_type)
  on conflict do nothing;
  update public.document_sequences set next_value = next_value + 1
   where company_id = p_company and doc_type = p_doc_type
  returning next_value - 1 into v_value;
  return p_doc_type || '-' || lpad(v_value::text, 6, '0');
end;
$$;

-- =====================================================================
-- Idempotencia (§3.5)
-- Devuelve el documento ya creado con esa clave, o null si es nueva.
-- Mismo intento con otro contenido → CLAVE_REUTILIZADA.
-- =====================================================================
create or replace function app.idem_begin(p_company uuid, p_key uuid, p_doc_type text, p_payload jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_hash  text := app.payload_hash(p_payload);
  v_rows  integer;
  v_row   public.idempotency_keys%rowtype;
begin
  if p_key is null then
    perform app.fail('CLAVE_REQUERIDA');
  end if;
  insert into public.idempotency_keys (company_id, key, request_hash, document_type)
  values (p_company, p_key, v_hash, p_doc_type)
  on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 1 then
    return null;
  end if;
  select * into v_row from public.idempotency_keys where company_id = p_company and key = p_key;
  if v_row.request_hash <> v_hash or v_row.document_type <> p_doc_type then
    perform app.fail('CLAVE_REUTILIZADA', 'el mismo intento llegó con otro contenido');
  end if;
  return v_row.document_id;
end;
$$;

create or replace function app.idem_finish(p_company uuid, p_key uuid, p_document uuid)
returns void language sql set search_path = '' as $$
  update public.idempotency_keys set document_id = p_document
   where company_id = p_company and key = p_key;
$$;

-- =====================================================================
-- Bitácora
-- =====================================================================
create or replace function app.audit(
  p_company uuid, p_action text, p_entity text, p_entity_id text,
  p_before jsonb default null, p_after jsonb default null, p_reason text default null)
returns void language sql set search_path = '' as $$
  insert into public.audit_log (company_id, action, entity, entity_id, before, after, reason)
  values (p_company, p_action, p_entity, p_entity_id, p_before, p_after, p_reason);
$$;

-- =====================================================================
-- Autorizaciones (§3.6)
-- =====================================================================

-- Qué límite cubre cada tipo. null = solo el Dueño decide.
create or replace function app.approval_limit_key(p_kind text)
returns text language sql immutable set search_path = '' as $$
  select case p_kind
    when 'descuento'       then 'descuento_pct'
    when 'devolucion'      then 'devolucion_monto'
    when 'pago_proveedor'  then 'pago_proveedor_monto'
    when 'promocion'       then 'promocion_pct'
    when 'merma'           then 'merma_monto'
    when 'anulacion'       then 'devolucion_monto'
    when 'diferencia_caja' then 'merma_monto'
    else null
  end;
$$;

-- ¿Puede p_user decidir algo de este tipo y tamaño sin el Dueño?
create or replace function app.within_limit(p_company uuid, p_kind text, p_amount numeric, p_percent numeric,
                                            p_user uuid default auth.uid())
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_key   text := app.approval_limit_key(p_kind);
  v_limit numeric;
begin
  v_limit := app.limit_value(p_company, coalesce(v_key, 'descuento_pct'), p_user);
  if v_limit is null then
    return true;                       -- Dueño
  end if;
  if v_key is null then
    return false;                      -- tipo reservado al Dueño
  end if;
  if v_key like '%_pct' then
    return coalesce(p_percent, 0) <= v_limit;
  end if;
  return coalesce(p_amount, 0) <= v_limit;
end;
$$;

-- Verifica que una aprobación vale para ESTE intento y ESTE contenido.
-- p_amount / p_percent: lo que el servidor calculó. La aprobación debe
-- cubrirlo; así nadie pide "1 %" para luego aplicar 30 %.
create or replace function app.assert_approved(
  p_company uuid, p_approval uuid, p_kind text, p_document_id uuid, p_payload jsonb,
  p_amount numeric default null, p_percent numeric default null)
returns void language plpgsql stable set search_path = '' as $$
declare
  v_row public.approval_requests%rowtype;
begin
  if p_approval is null then
    perform app.fail('REQUIERE_AUTORIZACION', p_kind);
  end if;
  select * into v_row from public.approval_requests where id = p_approval;
  if v_row.id is null or v_row.company_id <> p_company or v_row.kind <> p_kind
     or v_row.document_id <> p_document_id then
    perform app.fail('AUTORIZACION_INVALIDA', p_kind);
  end if;
  if v_row.status <> 'aprobada' then
    perform app.fail('AUTORIZACION_NO_APROBADA', v_row.status);
  end if;
  if v_row.payload_hash <> app.payload_hash(p_payload) then
    perform app.fail('AUTORIZACION_NO_COINCIDE', 'el documento cambió después de aprobarse');
  end if;
  if (p_amount is not null and coalesce(v_row.amount, 0) < p_amount)
     or (p_percent is not null and coalesce(v_row.percent, 0) < p_percent) then
    perform app.fail('AUTORIZACION_INSUFICIENTE', 'lo aprobado es menor que lo que se aplica');
  end if;
end;
$$;

-- =====================================================================
-- Kardex
-- =====================================================================
create or replace function app.bump_stock(p_company uuid, p_variant uuid, p_location uuid, p_lot uuid, p_delta numeric)
returns void language sql set search_path = '' as $$
  -- Un solo upsert: suma atómica con bloqueo de fila. Si la fila no
  -- existe y el delta es negativo, el trigger de "no negativo" lo frena.
  insert into public.stock_levels (company_id, variant_id, location_id, lot_id, quantity)
  values (p_company, p_variant, p_location, p_lot, p_delta)
  on conflict (company_id, variant_id, location_id, lot_key)
  do update set quantity = public.stock_levels.quantity + excluded.quantity, updated_at = now();
$$;

create or replace function app.assert_lot_sellable(p_lot uuid)
returns void language plpgsql stable set search_path = '' as $$
declare
  v_lot public.lots%rowtype;
begin
  if p_lot is null then
    return;
  end if;
  select * into v_lot from public.lots where id = p_lot;
  if v_lot.blocked then
    perform app.fail('LOTE_BLOQUEADO', v_lot.code);
  end if;
  if v_lot.expiry_date is not null and v_lot.expiry_date < app.gt_today() then
    perform app.fail('LOTE_VENCIDO', v_lot.code);
  end if;
end;
$$;

create or replace function app.variant_controls_expiry(p_company uuid, p_variant uuid)
returns boolean language plpgsql stable set search_path = '' as $$
declare
  v_flag boolean;
begin
  select p.controls_expiry into v_flag
    from public.product_variants v join public.products p on p.id = v.product_id
   where v.id = p_variant and v.company_id = p_company;
  if v_flag is null then
    perform app.fail('PRODUCTO_INVALIDO', coalesce(p_variant::text, 'null'));
  end if;
  return v_flag;
end;
$$;

-- Fila de costos bloqueada para esta transacción.
create or replace function app.lock_variant_cost(p_company uuid, p_variant uuid)
returns public.variant_costs language plpgsql set search_path = '' as $$
declare
  v_row public.variant_costs%rowtype;
begin
  insert into public.variant_costs (company_id, variant_id) values (p_company, p_variant)
  on conflict do nothing;
  select * into v_row from public.variant_costs
   where company_id = p_company and variant_id = p_variant for update;
  return v_row;
end;
$$;

-- Entrada valorada: nuevo promedio ponderado + capa PEPS.
create or replace function app.cost_in(p_company uuid, p_variant uuid, p_lot uuid, p_move bigint,
                                       p_qty numeric, p_cost numeric, p_is_purchase boolean)
returns void language plpgsql set search_path = '' as $$
declare
  v_vc   public.variant_costs%rowtype := app.lock_variant_cost(p_company, p_variant);
  v_prev numeric := greatest(v_vc.qty_on_hand, 0);
begin
  update public.variant_costs
     set avg_cost    = round((v_prev * v_vc.avg_cost + p_qty * p_cost) / (v_prev + p_qty), 4),
         qty_on_hand = qty_on_hand + p_qty,
         last_cost   = case when p_is_purchase and p_cost > 0 then p_cost else last_cost end,
         updated_at  = now()
   where company_id = p_company and variant_id = p_variant;
  insert into public.cost_layers (company_id, variant_id, lot_id, source_move_id, qty_in, qty_remaining, unit_cost)
  values (p_company, p_variant, p_lot, p_move, p_qty, p_qty, p_cost);
end;
$$;

-- Salida valorada: consume capas PEPS (solo del lote, si hay lote) y
-- devuelve el costo unitario según el método de la empresa.
-- Limitación conocida: al anular, lo devuelto entra como capa nueva al
-- final de la fila PEPS (no restaura la capa original). El promedio, que
-- es el costo oficial, no cambia.
create or replace function app.cost_out(p_company uuid, p_variant uuid, p_lot uuid, p_qty numeric)
returns numeric language plpgsql set search_path = '' as $$
declare
  v_vc     public.variant_costs%rowtype := app.lock_variant_cost(p_company, p_variant);
  v_left   numeric := p_qty;
  v_fifo   numeric := 0;
  v_take   numeric;
  r        record;
begin
  for r in
    select id, qty_remaining, unit_cost from public.cost_layers
     where company_id = p_company and variant_id = p_variant and qty_remaining > 0
       and (p_lot is null or lot_id = p_lot)      -- por lote: solo capas de ese lote
     order by id
     for update
  loop
    v_take := least(v_left, r.qty_remaining);
    update public.cost_layers set qty_remaining = qty_remaining - v_take where id = r.id;
    v_fifo := v_fifo + v_take * r.unit_cost;
    v_left := v_left - v_take;
    exit when v_left = 0;
  end loop;
  -- Capas faltantes (datos migrados): se valoran al promedio.
  v_fifo := v_fifo + v_left * v_vc.avg_cost;
  update public.variant_costs set qty_on_hand = qty_on_hand - p_qty, updated_at = now()
   where company_id = p_company and variant_id = p_variant;
  if (select cost_method from public.companies where id = p_company) = 'peps' then
    return round(v_fifo / p_qty, 4);
  end if;
  return v_vc.avg_cost;
end;
$$;

-- Movimiento único del Kardex. Devuelve el costo unitario aplicado.
-- p_unit_cost solo se usa en entradas desde fuera (compra, inicial).
create or replace function app.post_stock_move(
  p_company uuid, p_variant uuid, p_lot uuid, p_from uuid, p_to uuid, p_qty numeric,
  p_unit_cost numeric, p_doc_type text, p_doc_id uuid, p_line_id uuid default null)
returns numeric language plpgsql set search_path = '' as $$
declare
  v_from_kind text := app.location_kind(p_company, p_from);
  v_to_kind   text := app.location_kind(p_company, p_to);
  v_cost      numeric := coalesce(p_unit_cost, 0);
  v_move      bigint;
begin
  if app.variant_controls_expiry(p_company, p_variant) and p_lot is null then
    perform app.fail('LOTE_REQUERIDO', 'el producto controla vencimiento');
  end if;
  -- Un lote enviado por la app debe ser de esta empresa y esta variante.
  if p_lot is not null and not exists (select 1 from public.lots
                                        where id = p_lot and company_id = p_company and variant_id = p_variant) then
    perform app.fail('LOTE_INVALIDO');
  end if;
  if v_to_kind = 'cliente' then
    perform app.assert_lot_sellable(p_lot);
  end if;
  perform app.bump_stock(p_company, p_variant, p_from, p_lot, -p_qty);
  perform app.bump_stock(p_company, p_variant, p_to, p_lot, p_qty);
  if app.is_valued(v_from_kind) and not app.is_valued(v_to_kind) then
    v_cost := app.cost_out(p_company, p_variant, p_lot, p_qty);
  elsif app.is_valued(v_from_kind) then
    v_cost := (select avg_cost from public.variant_costs where company_id = p_company and variant_id = p_variant);
  end if;
  insert into public.stock_moves (company_id, variant_id, lot_id, from_location_id, to_location_id,
                                  quantity, unit_cost, document_type, document_id, document_line_id)
  values (p_company, p_variant, p_lot, p_from, p_to, p_qty, coalesce(v_cost, 0), p_doc_type, p_doc_id, p_line_id)
  returning id into v_move;
  if not app.is_valued(v_from_kind) and app.is_valued(v_to_kind) then
    perform app.cost_in(p_company, p_variant, p_lot, v_move, p_qty, v_cost, v_from_kind = 'proveedor');
  end if;
  return coalesce(v_cost, 0);
end;
$$;

-- Salida que elige lotes sola: el que vence primero (FA02, LQ02).
-- Devuelve el costo TOTAL de lo que salió.
create or replace function app.issue_stock(
  p_company uuid, p_variant uuid, p_lot uuid, p_from uuid, p_to uuid, p_qty numeric,
  p_doc_type text, p_doc_id uuid, p_line_id uuid default null)
returns numeric language plpgsql set search_path = '' as $$
declare
  v_left  numeric := p_qty;
  v_total numeric := 0;
  v_take  numeric;
  r       record;
begin
  if p_lot is not null or not app.variant_controls_expiry(p_company, p_variant) then
    return p_qty * app.post_stock_move(p_company, p_variant, p_lot, p_from, p_to, p_qty, null,
                                       p_doc_type, p_doc_id, p_line_id);
  end if;
  for r in
    select sl.lot_id, sl.quantity
      from public.stock_levels sl join public.lots l on l.id = sl.lot_id
     where sl.company_id = p_company and sl.variant_id = p_variant and sl.location_id = p_from
       and sl.quantity > 0 and not l.blocked
       and (l.expiry_date is null or l.expiry_date >= app.gt_today())
     order by l.expiry_date nulls last, l.created_at
  loop
    v_take := least(v_left, r.quantity);
    v_total := v_total + v_take * app.post_stock_move(p_company, p_variant, r.lot_id, p_from, p_to, v_take,
                                                      null, p_doc_type, p_doc_id, p_line_id);
    v_left := v_left - v_take;
    exit when v_left = 0;
  end loop;
  if v_left > 0 then
    perform app.fail('EXISTENCIA_INSUFICIENTE', 'no hay lotes vigentes suficientes');
  end if;
  return v_total;
end;
$$;

-- Revierte todos los movimientos de un documento (anulación): cada uno
-- vuelve de destino a origen con su mismo costo.
create or replace function app.reverse_stock(p_company uuid, p_doc_type text, p_doc_id uuid, p_new_doc_type text)
returns void language plpgsql set search_path = '' as $$
declare
  r record;
begin
  for r in
    select * from public.stock_moves
     where company_id = p_company and document_type = p_doc_type and document_id = p_doc_id
     order by id desc
  loop
    perform app.post_stock_move(p_company, r.variant_id, r.lot_id, r.to_location_id, r.from_location_id,
                                r.quantity, r.unit_cost, p_new_doc_type, p_doc_id, r.document_line_id);
  end loop;
end;
$$;

-- =====================================================================
-- Libro de dinero
-- p_lines: [{"account":"caja"|"account_id":uuid, "debit":n, "credit":n,
--            "customer_id", "supplier_id", "partner_company_id",
--            "money_account_id", "memo"}]
-- Las líneas en cero se ignoran. El cuadre lo valida el trigger diferido.
-- =====================================================================
create or replace function app.post_ledger(p_company uuid, p_date date, p_description text,
                                           p_doc_type text, p_doc_id uuid, p_lines jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_entry uuid;
begin
  perform app.assert_period_open(p_company, p_date);
  -- Nada que asentar (venta regalada sin costo): no se crea asiento vacío.
  if not exists (select 1 from jsonb_array_elements(p_lines) l
                  where round(coalesce((l->>'debit')::numeric, 0), 2) > 0
                     or round(coalesce((l->>'credit')::numeric, 0), 2) > 0) then
    return null;
  end if;
  insert into public.ledger_entries (company_id, entry_date, description, document_type, document_id)
  values (p_company, p_date, p_description, p_doc_type, p_doc_id)
  returning id into v_entry;

  insert into public.ledger_lines (entry_id, company_id, account_id, debit, credit, customer_id,
                                   supplier_id, partner_company_id, money_account_id, memo)
  select v_entry, p_company,
         coalesce((l->>'account_id')::uuid, app.account_id(p_company, l->>'account')),
         round(coalesce((l->>'debit')::numeric, 0), 2), round(coalesce((l->>'credit')::numeric, 0), 2),
         (l->>'customer_id')::uuid, (l->>'supplier_id')::uuid, (l->>'partner_company_id')::uuid,
         (l->>'money_account_id')::uuid, l->>'memo'
    from jsonb_array_elements(p_lines) l
   where round(coalesce((l->>'debit')::numeric, 0), 2) > 0 or round(coalesce((l->>'credit')::numeric, 0), 2) > 0;

  if exists (select 1 from public.ledger_lines ll join public.ledger_accounts a on a.id = ll.account_id
              where ll.entry_id = v_entry and a.company_id <> p_company) then
    perform app.fail('CUENTA_DE_OTRA_EMPRESA');
  end if;
  return v_entry;
end;
$$;

create or replace function app.reverse_entry(p_entry uuid, p_description text)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_old public.ledger_entries%rowtype;
  v_new uuid;
begin
  select * into v_old from public.ledger_entries where id = p_entry;
  perform app.assert_period_open(v_old.company_id, app.gt_today());
  insert into public.ledger_entries (company_id, entry_date, description, document_type, document_id, reverses_id)
  values (v_old.company_id, app.gt_today(), p_description, v_old.document_type, v_old.document_id, v_old.id)
  returning id into v_new;
  insert into public.ledger_lines (entry_id, company_id, account_id, debit, credit, customer_id,
                                   supplier_id, partner_company_id, money_account_id, memo)
  select v_new, company_id, account_id, credit, debit, customer_id, supplier_id,
         partner_company_id, money_account_id, memo
    from public.ledger_lines where entry_id = p_entry;
  return v_new;
end;
$$;

-- Cuenta del libro de una cuenta de dinero (validando la empresa).
create or replace function app.money_ledger_account(p_company uuid, p_money_account uuid)
returns uuid language plpgsql stable set search_path = '' as $$
declare
  v_id uuid;
begin
  select ledger_account_id into v_id from public.money_accounts
   where id = p_money_account and company_id = p_company and not archived;
  if v_id is null then
    perform app.fail('CUENTA_DINERO_INVALIDA');
  end if;
  return v_id;
end;
$$;
