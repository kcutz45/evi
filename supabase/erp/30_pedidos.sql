-- =====================================================================
-- 30_pedidos.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Pedidos a proveedores (PE-000001) y recibir contra ellos:
--            la entrega trae las líneas pedidas y el pedido pasa solo a
--            «recibido en parte» o «recibido».
--
-- POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso D. Las tablas existen desde
--            06_compras.sql, pero confirm_purchase_receipt (11) aceptaba
--            cualquier order_id / order_line_id sin revisarlos y nunca
--            cambiaba el estado del pedido. Al anular una entrega (28)
--            se devolvía qty_received pero no el estado.
--
-- REGLAS:
--   - Permiso nuevo compra.pedir (Dueño, Gerente y Bodeguero).
--   - confirm_purchase_order crea el pedido ya confirmado (sin borrador:
--     en la tienda el pedido se arma y se manda en el momento).
--   - Una presentación (y variante) pagada aparece una sola vez por pedido.
--   - Bonificaciones pedidas: líneas a Q0 que cuelgan de la pagada
--     (is_bonus, bonus_of), del mismo producto u otro.
--   - Recibir contra un pedido (triggers, sin tocar 11):
--       * la entrega solo puede apuntar a un pedido de la misma empresa
--         y proveedor, confirmado o recibido en parte (se bloquea la
--         fila: dos entregas del mismo pedido van una tras otra);
--       * cada línea con order_line_id debe ser de ese pedido, de la
--         misma presentación y variante, y bonificación con bonificación.
--   - El estado sale de lo recibido de las líneas pagadas cada vez que
--     cambia qty_received (al recibir y al anular una entrega): nada →
--     confirmada, algo → recibida_parcial, todo → recibida. Una
--     bonificación que no vino no deja el pedido abierto. Un pedido
--     cerrado a mano ya no cambia.
--   - Se puede volver a correr completo (columnas, índice y funciones).
--   - close_purchase_order: «ya no va a llegar lo que falta». Sin nada
--     recibido queda anulada; con algo, cerrada. Motivo obligatorio.
--   - Anular una entrega (28) devuelve qty_received y el estado; si el
--     pedido ya se cerró a mano, sigue cerrado. void_receipt se vuelve a
--     crear aquí para bloquear el pedido antes que el inventario (mismo
--     orden de bloqueos que al recibir: sin deadlock).
--   - Llegó más de lo pedido: se acepta (la tolerancia por línea, X05,
--     queda para después).
--
-- DEPENDE DE: 01 a 29.
-- USADO EN:   services/erp/pedidoService.ts
-- =====================================================================

insert into public.permissions (code, description)
values ('compra.pedir', 'Hacer y cerrar pedidos a proveedores')
on conflict do nothing;

insert into public.role_permissions (role_code, permission_code)
values ('dueno', 'compra.pedir'), ('gerente', 'compra.pedir'), ('bodeguero', 'compra.pedir')
on conflict do nothing;

alter table public.purchase_orders
  add column if not exists closed_by    uuid,
  add column if not exists closed_at    timestamptz,
  add column if not exists close_reason text;

-- Bonificación pedida: «por 100 fardos, 2 bandejas gratis». Cuelga de la
-- línea pagada (bonus_of), a Q0, del mismo producto u otro.
alter table public.purchase_order_lines
  add column if not exists is_bonus boolean not null default false,
  add column if not exists bonus_of uuid references public.purchase_order_lines(id);
alter table public.purchase_order_lines drop constraint if exists purchase_order_lines_bonus_check;
alter table public.purchase_order_lines add constraint purchase_order_lines_bonus_check
  check (is_bonus = (bonus_of is not null) and (not is_bonus or unit_cost = 0));

-- Por variante: una caja surtida (06, assortment_template_id) es una
-- presentación con varias variantes, una línea cada una. Las
-- bonificaciones se pueden repetir (dos productos pueden traer la misma).
drop index if exists public.purchase_order_lines_presentation_idx;
create unique index purchase_order_lines_presentation_idx
  on public.purchase_order_lines (order_id, presentation_id, variant_id) where not is_bonus;
create index if not exists purchase_orders_open_idx
  on public.purchase_orders (company_id, status, expected_date);
-- El índice único de arriba es parcial: estos cubren leer todas las líneas
-- de un pedido (con bonos), los bonos de una línea y anular una entrega.
create index if not exists purchase_order_lines_order_idx on public.purchase_order_lines (order_id);
create index if not exists purchase_order_lines_bonus_of_idx
  on public.purchase_order_lines (bonus_of) where bonus_of is not null;
create index if not exists purchase_receipt_lines_order_line_idx
  on public.purchase_receipt_lines (order_line_id) where order_line_id is not null;

-- =====================================================================
-- Una línea del pedido (pagada, o bonificación si p_bonus_of no es null).
-- Devuelve su id.
-- =====================================================================
create or replace function app.order_line_insert(p_company uuid, p_order uuid, l jsonb, p_bonus_of uuid)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_pres    public.presentations%rowtype;
  v_variant uuid := (l->>'variant_id')::uuid;
  v_qty     numeric := (l->>'quantity')::numeric;
  v_cost    numeric := case when p_bonus_of is null then (l->>'unit_cost')::numeric else 0 end;
  v_id      uuid;
begin
  select * into v_pres from public.presentations
   where id = (l->>'presentation_id')::uuid and company_id = p_company and purchasable;
  if v_pres.id is null or not exists (select 1 from public.product_variants
                                        where id = v_variant and product_id = v_pres.product_id)
     or v_qty is null or round(v_qty, 3) <= 0 or v_cost is null or v_cost < 0 then
    perform app.fail('LINEA_INVALIDA', coalesce(l->>'presentation_id', ''));
  end if;
  if p_bonus_of is null and exists (select 1 from public.purchase_order_lines
                                     where order_id = p_order and presentation_id = v_pres.id
                                       and variant_id = v_variant and not is_bonus) then
    perform app.fail('LINEA_REPETIDA', v_pres.id::text);
  end if;
  insert into public.purchase_order_lines (order_id, presentation_id, variant_id, quantity, factor, unit_cost,
                                           is_bonus, bonus_of)
  values (p_order, v_pres.id, v_variant, v_qty, v_pres.factor, round(v_cost, 4), p_bonus_of is not null, p_bonus_of)
  returning id into v_id;
  return v_id;
end;
$$;

-- =====================================================================
-- Pedido nuevo, ya confirmado.
-- p_payload = {"supplier_id","expected_date","notes"?,
--   "lines":[{"presentation_id","variant_id","quantity","unit_cost",
--             "bonuses"?:[{"presentation_id","variant_id","quantity"}]}]}
-- unit_cost: por presentación, sin IVA (el precio esperado).
-- =====================================================================
create or replace function public.confirm_purchase_order(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_supplier uuid := (p_payload->>'supplier_id')::uuid;
  v_date     date := (p_payload->>'expected_date')::date;
  l          jsonb;
  b          jsonb;
  v_line     uuid;
begin
  perform app.require_permission(p_company, 'compra.pedir');
  v_existing := app.idem_begin(p_company, p_key, 'purchase_order', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  if not exists (select 1 from public.suppliers where id = v_supplier and company_id = p_company and not archived) then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  if v_date is null or v_date < app.gt_today() then
    perform app.fail('FECHA_INVALIDA', 'el pedido llega hoy o después');
  end if;
  if jsonb_array_length(coalesce(p_payload->'lines', '[]'::jsonb)) = 0 then
    perform app.fail('PEDIDO_VACIO');
  end if;
  insert into public.purchase_orders (id, company_id, supplier_id, number, status, expected_date, notes,
                                      confirmed_at)
  values (v_id, p_company, v_supplier, app.next_number(p_company, 'PE'), 'confirmada', v_date,
          nullif(trim(p_payload->>'notes'), ''), now());

  for l in select value from jsonb_array_elements(p_payload->'lines') loop
    v_line := app.order_line_insert(p_company, v_id, l, null);
    for b in select value from jsonb_array_elements(coalesce(l->'bonuses', '[]'::jsonb)) loop
      perform app.order_line_insert(p_company, v_id, b, v_line);
    end loop;
  end loop;

  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'compra.pedir', 'purchase_orders', v_id::text, null,
    jsonb_build_object('proveedor', v_supplier, 'llega', v_date));
  return v_id;
end;
$$;

-- =====================================================================
-- Cerrar lo que ya no va a llegar.
-- =====================================================================
create or replace function public.close_purchase_order(p_company uuid, p_order uuid, p_reason text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_order  public.purchase_orders%rowtype;
  v_status text;
begin
  perform app.require_permission(p_company, 'compra.pedir');
  if length(trim(coalesce(p_reason, ''))) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explicá por qué se cierra');
  end if;
  select * into v_order from public.purchase_orders
   where id = p_order and company_id = p_company for update;
  if v_order.id is null then
    perform app.fail('PEDIDO_INVALIDO');
  end if;
  if v_order.status = 'recibida' then
    perform app.fail('PEDIDO_COMPLETO', v_order.number);
  end if;
  if v_order.status not in ('confirmada', 'recibida_parcial') then
    perform app.fail('PEDIDO_CERRADO', v_order.number);
  end if;
  v_status := case when exists (select 1 from public.purchase_order_lines
                                 where order_id = v_order.id and qty_received > 0)
                   then 'cerrada' else 'anulada' end;
  update public.purchase_orders
     set status = v_status, closed_by = auth.uid(), closed_at = now(), close_reason = trim(p_reason)
   where id = v_order.id;
  perform app.audit(p_company, 'compra.cerrar_pedido', 'purchase_orders', v_order.id::text,
    jsonb_build_object('status', v_order.status), jsonb_build_object('status', v_status), trim(p_reason));
  return v_status;
end;
$$;

-- =====================================================================
-- La entrega solo apunta a un pedido abierto del mismo proveedor.
-- FOR UPDATE: dos entregas del mismo pedido no se cruzan, y nadie lo
-- cierra mientras se recibe.
-- =====================================================================
create or replace function app.check_receipt_order()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_order public.purchase_orders%rowtype;
begin
  if new.order_id is null then
    return new;
  end if;
  select * into v_order from public.purchase_orders
   where id = new.order_id and company_id = new.company_id for update;
  if v_order.id is null or v_order.supplier_id <> new.supplier_id then
    perform app.fail('PEDIDO_INVALIDO');
  end if;
  if v_order.status not in ('confirmada', 'recibida_parcial') then
    perform app.fail('PEDIDO_CERRADO', v_order.number);
  end if;
  return new;
end;
$$;

drop trigger if exists purchase_receipts_order_check on public.purchase_receipts;
create trigger purchase_receipts_order_check
  before insert or update of order_id on public.purchase_receipts
  for each row execute function app.check_receipt_order();

create or replace function app.check_receipt_line_order()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_order uuid;
begin
  if new.order_line_id is null then
    return new;
  end if;
  select order_id into v_order from public.purchase_receipts where id = new.receipt_id;
  if v_order is null or not exists (
       select 1 from public.purchase_order_lines
        where id = new.order_line_id and order_id = v_order
          and presentation_id = new.presentation_id and variant_id = new.variant_id
          and is_bonus = new.is_bonus) then
    perform app.fail('LINEA_PEDIDO_INVALIDA', new.order_line_id::text);
  end if;
  return new;
end;
$$;

drop trigger if exists purchase_receipt_lines_order_check on public.purchase_receipt_lines;
create trigger purchase_receipt_lines_order_check
  before insert or update of order_line_id on public.purchase_receipt_lines
  for each row execute function app.check_receipt_line_order();

-- =====================================================================
-- Estado del pedido según lo recibido (al recibir y al anular entregas).
-- =====================================================================
create or replace function app.refresh_order_status()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_any boolean;
  v_all boolean;
begin
  select bool_or(qty_received > 0), bool_and(qty_received >= quantity)
    into v_any, v_all
    from public.purchase_order_lines where order_id = new.order_id and not is_bonus;
  update public.purchase_orders
     set status = case when v_all then 'recibida' when v_any then 'recibida_parcial' else 'confirmada' end
   where id = new.order_id and status in ('confirmada', 'recibida_parcial', 'recibida');
  return null;
end;
$$;

drop trigger if exists purchase_order_lines_status on public.purchase_order_lines;
create trigger purchase_order_lines_status
  after update of qty_received on public.purchase_order_lines
  for each row when (old.qty_received is distinct from new.qty_received)
  execute function app.refresh_order_status();

-- =====================================================================
-- 28 con el pedido bloqueado primero (ver REGLAS).
-- =====================================================================
create or replace function app.void_receipt(p_company uuid, p_receipt uuid, p_reason text)
returns void language plpgsql set search_path = '' as $$
declare
  v_rec    public.purchase_receipts%rowtype;
  m        public.stock_moves%rowtype;
  v_entry  uuid;
begin
  select * into v_rec from public.purchase_receipts
   where id = p_receipt and company_id = p_company for update;
  if v_rec.id is null then
    perform app.fail('RECEPCION_INVALIDA');
  end if;
  if v_rec.status = 'anulada' then
    perform app.fail('ENTREGA_YA_ANULADA', v_rec.number);
  end if;
  if v_rec.status <> 'confirmada' then
    perform app.fail('RECEPCION_INVALIDA', v_rec.status);
  end if;
  -- 30: el pedido se bloquea antes que el inventario, en el mismo orden
  -- que al recibir; si no, recibir y anular a la vez se trancan.
  if v_rec.order_id is not null then
    perform 1 from public.purchase_orders where id = v_rec.order_id and company_id = p_company for update;
  end if;
  if exists (select 1 from public.supplier_invoice_receipts ir
               join public.supplier_invoices i on i.id = ir.invoice_id
              where ir.receipt_id = v_rec.id and i.status <> 'anulada') then
    perform app.fail('ENTREGA_CON_COMPRA', v_rec.number);
  end if;

  -- Orden fijo (variante, lote): dos anulaciones a la vez no se trancan.
  for m in
    select * from public.stock_moves
     where company_id = p_company and document_type = 'receipt' and document_id = v_rec.id
     order by variant_id, lot_id nulls first, id
  loop
    perform app.undo_stock_in(p_company, m, 'receipt_void', v_rec.number);
  end loop;

  -- Sale al mismo costo con que entró: el asiento es el espejo exacto del
  -- de la recepción, hoy (igual que el Kardex, que se mueve hoy).
  select e.id into v_entry from public.ledger_entries e
   where e.company_id = p_company and e.document_type = 'receipt' and e.document_id = v_rec.id
     and e.reverses_id is null
     and not exists (select 1 from public.ledger_entries r where r.reverses_id = e.id);
  if v_entry is not null then
    perform app.reverse_entry_on(v_entry, app.gt_today(), 'Anulación de la entrega ' || v_rec.number || ' — ' || p_reason);
  end if;

  -- Sumado por línea: una línea del pedido puede llegar en varios lotes, y
  -- update ... from con varias filas por destino solo aplicaría una.
  update public.purchase_order_lines ol set qty_received = ol.qty_received - s.q
    from (select rl.order_line_id, sum(rl.quantity) as q
            from public.purchase_receipt_lines rl
           where rl.receipt_id = v_rec.id and rl.order_line_id is not null
           group by rl.order_line_id) s
   where ol.id = s.order_line_id;

  update public.purchase_receipts
     set status = 'anulada', voided_by = auth.uid(), voided_at = now(), void_reason = p_reason
   where id = v_rec.id;
  perform app.audit(p_company, 'compra.anular_entrega', 'purchase_receipts', v_rec.id::text,
    jsonb_build_object('status', 'confirmada'), jsonb_build_object('status', 'anulada'), p_reason);
end;
$$;

revoke execute on function app.void_receipt(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function app.order_line_insert(uuid, uuid, jsonb, uuid) from public, anon, authenticated;
revoke execute on function app.check_receipt_order() from public, anon, authenticated;
revoke execute on function app.check_receipt_line_order() from public, anon, authenticated;
revoke execute on function app.refresh_order_status() from public, anon, authenticated;
revoke execute on function public.confirm_purchase_order(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.close_purchase_order(uuid, uuid, text) from public, anon;
grant execute on function public.confirm_purchase_order(uuid, uuid, jsonb) to authenticated;
grant execute on function public.close_purchase_order(uuid, uuid, text) to authenticated;
