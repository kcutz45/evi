-- =====================================================================
-- 63_pedido_visitador.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: El pedido que se arma por partes con el visitador, y lo que
--            se acordó con él: quién lo tomó y cuándo se paga.
--
-- POR QUÉ EXISTE: El visitador llega, el pedido se va armando y se envía
--            después (dueño, 28-dic-2026; docs/PROPUESTA_COMPRAS.md, etapa
--            5). Guardado en la base lo continúa cualquiera que pida, desde
--            otro teléfono.
--
-- REGLAS:
--   - Lo que se arma no es un pedido: no tiene número, no aparece en «Por
--     recibir» y no mueve inventario, dinero ni libro.
--   - Pide compra.pedir, igual que hacer un pedido (guarda costos).
--   - Uno armándose por proveedor y visitador. Dos visitadores de la misma
--     distribuidora sí pueden tener cada uno el suyo.
--   - version: si otra persona lo cambió mientras tanto, no se pisa.
--   - send_purchase_order crea el pedido con las mismas reglas de 30 y, en la
--     misma operación, cierra lo que se estaba armando.
--   - pay_date nulo = se paga al recibir. La deuda nace al registrar la
--     compra, no aquí: esta fecha solo se propone como vencimiento.
--   - Re-ejecutable. No cambia pedidos ni compras existentes.
--
-- DEPENDE DE: 30_pedidos.sql, 50_visitadores.sql, 60_compra_en_ruta.sql.
--            No necesita el 58.
-- PROBADO EN: tests/pedido_visitador.mjs
-- USADO EN:   services/erp/pedidoArmadoService.ts, pedidoService.ts
-- =====================================================================

alter table public.purchase_orders
  add column if not exists visitor_id uuid references public.supplier_visitors(id),
  add column if not exists pay_date   date,
  -- Separa «se acordó pagar al recibir» de «no se acordó nada» (pedidos de antes).
  add column if not exists terms_agreed boolean not null default false;

create table if not exists public.purchase_order_drafts (
  id             uuid primary key,
  company_id     uuid not null references public.companies(id),
  supplier_id    uuid not null references public.suppliers(id),
  visitor_id     uuid references public.supplier_visitors(id),
  expected_date  date,
  pay_date       date,
  notes          text check (char_length(notes) <= 500),
  lines          jsonb not null check (jsonb_typeof(lines) = 'array'),
  version        integer not null default 1,
  status         text not null default 'armando' check (status in ('armando', 'enviado', 'descartado')),
  order_id       uuid references public.purchase_orders(id),
  created_by     uuid not null default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_by     uuid not null default auth.uid(),
  updated_at     timestamptz not null default now(),
  constraint purchase_order_drafts_sent check ((status = 'enviado') = (order_id is not null))
);
create unique index if not exists purchase_order_drafts_open_uidx
  on public.purchase_order_drafts (company_id, supplier_id, coalesce(visitor_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where status = 'armando';

-- Nadie la lee ni la escribe directo: solo por las funciones de abajo.
alter table public.purchase_order_drafts enable row level security;
revoke all on public.purchase_order_drafts from public, anon, authenticated;

create or replace function app.check_order_visitor(p_company uuid, p_supplier uuid, p_visitor uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if p_visitor is not null and not exists (select 1 from public.supplier_visitors
       where id = p_visitor and supplier_id = p_supplier and company_id = p_company and not archived) then
    perform app.fail('VISITADOR_INVALIDO');
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- p_payload = {"id","version","supplier_id","visitor_id"?,"expected_date"?,
--              "pay_date"?,"notes"?,"lines":[…]}
-- id: lo pone la app. version: la última que vio; 0 = nuevo.
-- lines: como las lleva la pantalla (pueden estar a medias).
-- Devuelve la versión nueva.
-- ---------------------------------------------------------------------
create or replace function public.save_order_draft(p_company uuid, p_payload jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_id       uuid := (p_payload->>'id')::uuid;
  v_version  integer := coalesce((p_payload->>'version')::integer, 0);
  v_supplier uuid := (p_payload->>'supplier_id')::uuid;
  v_visitor  uuid := (p_payload->>'visitor_id')::uuid;
  v_lines    jsonb := p_payload->'lines';
  v_notes    text := nullif(trim(p_payload->>'notes'), '');
  d          public.purchase_order_drafts%rowtype;
begin
  perform app.require_permission(p_company, 'compra.pedir');
  if not exists (select 1 from public.suppliers where id = v_supplier and company_id = p_company and not archived) then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  perform app.check_order_visitor(p_company, v_supplier, v_visitor);
  if v_id is null or jsonb_typeof(v_lines) is distinct from 'array'
     or jsonb_array_length(v_lines) not between 1 and 300 or length(v_lines::text) > 300000 then
    perform app.fail('PEDIDO_VACIO');
  end if;
  if length(v_notes) > 500 then
    perform app.fail('NOTA_LARGA');
  end if;

  select * into d from public.purchase_order_drafts where id = v_id for update;
  if d.id is null then
    if v_version <> 0 then
      perform app.fail('ARMADO_CERRADO');
    end if;
    insert into public.purchase_order_drafts (id, company_id, supplier_id, visitor_id, expected_date, pay_date, notes, lines)
    values (v_id, p_company, v_supplier, v_visitor, (p_payload->>'expected_date')::date, (p_payload->>'pay_date')::date, v_notes, v_lines);
    return 1;
  end if;
  if d.company_id <> p_company or d.status <> 'armando' then
    perform app.fail('ARMADO_CERRADO');
  end if;
  -- El mismo guardado, repetido porque la respuesta no llegó.
  if d.version = v_version + 1 and d.updated_by = auth.uid() and d.lines = v_lines and d.supplier_id = v_supplier
     and d.visitor_id is not distinct from v_visitor and d.notes is not distinct from v_notes
     and d.expected_date is not distinct from (p_payload->>'expected_date')::date
     and d.pay_date is not distinct from (p_payload->>'pay_date')::date then
    return d.version;
  end if;
  if d.version <> v_version then
    perform app.fail('ARMADO_CAMBIADO');
  end if;
  update public.purchase_order_drafts
     set supplier_id = v_supplier, visitor_id = v_visitor, expected_date = (p_payload->>'expected_date')::date,
         pay_date = (p_payload->>'pay_date')::date, notes = v_notes, lines = v_lines,
         version = d.version + 1, updated_by = auth.uid(), updated_at = now()
   where id = v_id;
  return d.version + 1;
exception when unique_violation then
  perform app.fail('ARMADO_REPETIDO');
end;
$$;

create or replace function public.discard_order_draft(p_company uuid, p_draft uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'compra.pedir');
  -- Si otra persona ya lo envió o lo descartó, no hay nada que hacer.
  update public.purchase_order_drafts
     set status = 'descartado', updated_by = auth.uid(), updated_at = now()
   where id = p_draft and company_id = p_company and status = 'armando';
end;
$$;

create or replace function public.order_drafts(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'compra.pedir');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', d.id, 'version', d.version, 'proveedor_id', d.supplier_id, 'proveedor', s.name,
             'visitador_id', v.id, 'visitador', v.name, 'llega', d.expected_date, 'paga', d.pay_date, 'notas', d.notes,
             'lineas', d.lines, 'cambiado', d.updated_at, 'por', (select u.full_name from public.user_profiles u where u.id = d.updated_by)) order by d.updated_at desc, d.id)
      from public.purchase_order_drafts d
      join public.suppliers s on s.id = d.supplier_id
      -- Un visitador que ya se quitó no se propone de nuevo.
      left join public.supplier_visitors v on v.id = d.visitor_id and not v.archived
     where d.company_id = p_company and d.status = 'armando'), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------
-- p_payload = el de confirm_purchase_order (30) y además
--   {"visitor_id"?,"pay_date"?,"draft_id"?,"draft_version"?}
-- Devuelve el id del pedido.
-- ---------------------------------------------------------------------
create or replace function public.send_purchase_order(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_visitor uuid := (p_payload->>'visitor_id')::uuid;
  v_pay     date := (p_payload->>'pay_date')::date;
  v_draft   uuid := (p_payload->>'draft_id')::uuid;
  v_order   uuid;
  v_done    boolean;
  d         public.purchase_order_drafts%rowtype;
begin
  perform app.require_permission(p_company, 'compra.pedir');
  if v_draft is not null then
    select * into d from public.purchase_order_drafts where id = v_draft and company_id = p_company for update;
  end if;
  v_done  := exists (select 1 from public.purchase_orders where company_id = p_company and id = d.order_id);
  v_order := public.confirm_purchase_order(p_company, p_key, p_payload);
  if v_done and d.order_id = v_order then
    return v_order;                                  -- el mismo envío, repetido
  end if;
  if v_draft is not null then
    if d.id is null or d.status <> 'armando' then
      perform app.fail('ARMADO_CERRADO');            -- deshace también el pedido
    end if;
    if d.version <> coalesce((p_payload->>'draft_version')::integer, 0) then
      perform app.fail('ARMADO_CAMBIADO');
    end if;
    update public.purchase_order_drafts
       set status = 'enviado', order_id = v_order, updated_by = auth.uid(), updated_at = now()
     where id = v_draft;
  end if;
  -- Repetido sin armado: el pedido ya tiene lo acordado.
  if exists (select 1 from public.purchase_orders where id = v_order and terms_agreed) then
    return v_order;
  end if;
  perform app.check_order_visitor(p_company, (p_payload->>'supplier_id')::uuid, v_visitor);
  if v_pay < (select expected_date from public.purchase_orders where id = v_order) then
    perform app.fail('PAGO_ANTES_DE_LLEGAR');
  end if;
  update public.purchase_orders set visitor_id = v_visitor, pay_date = v_pay, terms_agreed = true where id = v_order;
  return v_order;
end;
$$;

-- ---------------------------------------------------------------------
-- Lo acordado en cada pedido. entregas: para proponer la fecha cuando la
-- compra se registra después de recibir.
-- ---------------------------------------------------------------------
create or replace function public.order_agreements(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'pedido_id', o.id, 'visitador', v.name, 'telefono', v.phone, 'paga', o.pay_date,
             'entregas', coalesce((select jsonb_agg(r.id) from public.purchase_receipts r
                                    where r.order_id = o.id and r.status = 'confirmada'), '[]'::jsonb)))
      from public.purchase_orders o
      left join public.supplier_visitors v on v.id = o.visitor_id
     where o.company_id = p_company and o.status <> 'anulada'
       and o.terms_agreed
       and (o.status in ('confirmada', 'recibida_parcial') or o.created_at > now() - interval '180 days')), '[]'::jsonb);
end;
$$;

revoke all on function app.check_order_visitor(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.save_order_draft(uuid, jsonb) from public, anon;
revoke execute on function public.discard_order_draft(uuid, uuid) from public, anon;
revoke execute on function public.order_drafts(uuid) from public, anon;
revoke execute on function public.send_purchase_order(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.order_agreements(uuid) from public, anon;
grant execute on function public.save_order_draft(uuid, jsonb) to authenticated;
grant execute on function public.discard_order_draft(uuid, uuid) to authenticated;
grant execute on function public.order_drafts(uuid) to authenticated;
grant execute on function public.send_purchase_order(uuid, uuid, jsonb) to authenticated;
grant execute on function public.order_agreements(uuid) to authenticated;

notify pgrst, 'reload schema';
