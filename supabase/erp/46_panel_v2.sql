-- =====================================================================
-- 46_panel_v2.sql — El Panel nuevo: dinero, lo recibido hoy, deudas y
--                   qué bloques ve cada persona
-- ---------------------------------------------------------------------
-- PROPÓSITO: Completa today_panel (43) con lo que pide el Panel de 6
--            bloques (docs/PANEL_INVESTIGACION.md, ronda 17 de Aty):
--              dinero     → saldo de cada cuenta (del libro, igual que
--                           money_account_balances en 22) y el efectivo
--                           esperado del turno abierto
--                           (config.editar: quien ve Cuentas y bancos)
--              recibido   → entregas confirmadas hoy, con su valor como
--                           en el papel: con IVA si el proveedor es de
--                           régimen general (como compraService.ts)
--                           (compra.recibir)
--              tareas     → suma deuda_total (pago.registrar) y
--                           fiado_total (cobro.registrar)
--              preferencia→ orden y bloques ocultos de quien pregunta
--            y save_panel_preferences para guardarla.
--
-- POR QUÉ EXISTE: El dueño pidió (23-dic-2026) un Panel que diga cuánto
--            dinero hay y qué entró hoy, y que cada persona lo ajuste.
--            La preferencia va en una tabla propia: company_members
--            tiene una fila por rol, no una por persona.
--
-- DEPENDE DE: 43 (today_panel, panel_sales, panel_tasks), 09 (fail,
--             is_member, has_permission), 10 (session_expected),
--             05, 06, 20 (tablas que lee)
-- USADO EN:   src/services/erp/panelService.ts
-- Se puede correr más de una vez.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Preferencia del Panel por persona y empresa.
-- ---------------------------------------------------------------------
create table if not exists public.panel_preferences (
  company_id  uuid not null references public.companies(id),
  user_id     uuid not null references auth.users(id),
  layout      jsonb not null,
  updated_at  timestamptz not null default now(),
  primary key (company_id, user_id)
);

alter table public.panel_preferences enable row level security;
drop policy if exists panel_preferences_read on public.panel_preferences;
-- Cada quien lee solo la suya; se escribe únicamente por save_panel_preferences.
create policy panel_preferences_read on public.panel_preferences for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.panel_preferences from anon, authenticated;
grant select on public.panel_preferences to authenticated;

-- Claves de bloque que entiende el Panel (lib/panelGadgets.ts, ClaveBloquePanel).
create or replace function app.panel_block_keys()
returns text[] language sql immutable set search_path = '' as $$
  select array['cifras', 'hoy', 'ventas_mes', 'mas_vendido', 'recibido', 'dinero'];
$$;

-- ---------------------------------------------------------------------
-- Dinero: cada cuenta activa con su saldo del libro y el turno abierto.
-- ---------------------------------------------------------------------
create or replace function app.panel_money(p_company uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with saldos as (
    select m.id, m.name, m.kind, coalesce(sum(l.debit - l.credit), 0)::numeric(14,2) as saldo
      from public.money_accounts m
      left join public.ledger_lines l on l.account_id = m.ledger_account_id and l.company_id = p_company
     where m.company_id = p_company and not m.archived
     group by m.id, m.name, m.kind
  ), turno as (
    select r.name, app.session_expected(s.id) as esperado
      from public.cash_sessions s
      join public.cash_registers r on r.id = s.register_id
     where s.company_id = p_company and s.status = 'abierta'
     order by s.opened_at
     limit 1
  )
  select jsonb_build_object(
    'total', (select coalesce(sum(saldo), 0) from saldos),
    'caja_abierta', (select jsonb_build_object('nombre', t.name, 'esperado', t.esperado) from turno t),
    'cuentas', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'nombre', s.name,
                                                             'tipo', s.kind, 'saldo', s.saldo)
                                          order by s.saldo desc, s.name)
                           from saldos s), '[]'::jsonb));
$$;

-- ---------------------------------------------------------------------
-- Lo recibido hoy: entregas confirmadas, las 5 de más valor y el total.
-- ---------------------------------------------------------------------
create or replace function app.panel_received(p_company uuid, p_hoy date)
returns jsonb language sql stable security definer set search_path = '' as $$
  with tasa as (
    select 0.12::numeric as iva   -- IVA de Guatemala (lib/constants.ts TASA_IVA), como en 26
  ), hoy as (
    select r.id, r.number, sp.name as proveedor, r.confirmed_at,
           round(coalesce(sum(l.quantity * l.unit_cost), 0)
                 * case when sp.tax_regime = 'general' then 1 + t.iva else 1 end, 2) as valor
      from tasa t, public.purchase_receipts r
      join public.suppliers sp on sp.id = r.supplier_id
      left join public.purchase_receipt_lines l on l.receipt_id = r.id
     where r.company_id = p_company and r.status = 'confirmada' and r.business_date = p_hoy
     group by r.id, r.number, sp.name, sp.tax_regime, r.confirmed_at, t.iva
  )
  select jsonb_build_object(
    'total', (select coalesce(sum(valor), 0) from hoy),
    'cantidad', (select count(*) from hoy),
    'entregas', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'proveedor', x.proveedor,
                                                              'numero', x.number, 'valor', x.valor)
                                           order by x.valor desc)
                            from (select * from hoy order by valor desc, confirmed_at desc limit 5) x),
                         '[]'::jsonb));
$$;

-- ---------------------------------------------------------------------
-- Totales de deuda: lo que se les debe a proveedores y lo que deben los
-- clientes (fiado). Solo con el mismo permiso que sus tareas en 43.
-- ---------------------------------------------------------------------
create or replace function app.panel_debts(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb := '{}'::jsonb;
begin
  if app.has_permission(p_company, 'pago.registrar') then
    v := v || jsonb_build_object('deuda_total', (
      select coalesce(sum(total - amount_paid), 0) from public.supplier_invoices
       where company_id = p_company and status = 'confirmada' and payment_status <> 'pagada'));
  end if;
  if app.has_permission(p_company, 'cobro.registrar') then
    v := v || jsonb_build_object('fiado_total', (
      select coalesce(sum(total - amount_paid), 0) from public.sales
       where company_id = p_company and status = 'confirmada' and is_credit and payment_status <> 'pagada'));
  end if;
  return v;
end;
$$;

-- ---------------------------------------------------------------------
-- today_panel: lo de 43 más dinero, recibido, deudas y la preferencia.
-- Las claves nuevas solo aparecen si el rol tiene el permiso; la app
-- no pinta el bloque si la clave falta (null).
-- ---------------------------------------------------------------------
create or replace function public.today_panel(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_hoy date := app.gt_today();
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'empresa');
  end if;
  return jsonb_build_object(
    'fecha', v_hoy,
    'ventas', case when app.has_permission(p_company, 'reportes.ver')
                   then app.panel_sales(p_company, v_hoy) end,
    'tareas', app.panel_tasks(p_company, v_hoy) || app.panel_debts(p_company),
    'dinero', case when app.has_permission(p_company, 'config.editar')
                   then app.panel_money(p_company) end,
    'recibido', case when app.has_permission(p_company, 'compra.recibir')
                     then app.panel_received(p_company, v_hoy) end,
    'preferencia', (select layout from public.panel_preferences
                     where company_id = p_company and user_id = auth.uid()));
end;
$$;

-- ---------------------------------------------------------------------
-- Guardar la preferencia: { "orden": [...], "ocultos": [...] } solo con
-- claves conocidas y sin repetir. Cualquier miembro guarda la suya.
-- ---------------------------------------------------------------------
create or replace function public.save_panel_preferences(p_company uuid, p_layout jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_orden   text[];
  v_ocultos text[];
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'empresa');
  end if;
  if jsonb_typeof(p_layout) <> 'object'
     or jsonb_typeof(p_layout -> 'orden') <> 'array'
     or jsonb_typeof(p_layout -> 'ocultos') <> 'array' then
    perform app.fail('PANEL_PREFERENCIA_INVALIDA', 'forma');
  end if;
  select coalesce(array_agg(x), '{}') into v_orden from jsonb_array_elements_text(p_layout -> 'orden') x;
  select coalesce(array_agg(x), '{}') into v_ocultos from jsonb_array_elements_text(p_layout -> 'ocultos') x;
  if not (v_orden <@ app.panel_block_keys() and v_ocultos <@ app.panel_block_keys())
     or cardinality(v_orden) <> (select count(distinct x) from unnest(v_orden) x)
     or cardinality(v_ocultos) <> (select count(distinct x) from unnest(v_ocultos) x) then
    perform app.fail('PANEL_PREFERENCIA_INVALIDA', 'claves');
  end if;
  insert into public.panel_preferences (company_id, user_id, layout)
  values (p_company, auth.uid(), jsonb_build_object('orden', to_jsonb(v_orden), 'ocultos', to_jsonb(v_ocultos)))
  on conflict (company_id, user_id)
  do update set layout = excluded.layout, updated_at = now();
end;
$$;

revoke execute on function app.panel_block_keys() from public, anon, authenticated;
revoke execute on function app.panel_money(uuid) from public, anon, authenticated;
revoke execute on function app.panel_received(uuid, date) from public, anon, authenticated;
revoke execute on function app.panel_debts(uuid) from public, anon, authenticated;
revoke execute on function public.today_panel(uuid) from public, anon;
grant execute on function public.today_panel(uuid) to authenticated;
revoke execute on function public.save_panel_preferences(uuid, jsonb) from public, anon;
grant execute on function public.save_panel_preferences(uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
