-- =====================================================================
-- 68_gastos.sql — gastos fijos, variables y otros, por empresa
--
-- PROPÓSITO: Registrar cada gasto con su tipo y categoría, de qué cuenta
--            salió, y llevar los gastos fijos con su próxima fecha de pago.
-- POR QUÉ EXISTE: Pedido del dueño (30-dic-2026). Las tablas del 08 nunca
--            tuvieron función: solo existía «gasto operativo», sin decir
--            si fue luz, alquiler o flete.
-- REGLAS:
--   1. Gerente y Dueño (gasto.registrar) usan cualquier cuenta. Quien solo
--      mueve efectivo (caja.movimiento) paga desde su propio turno abierto
--      y ve únicamente los gastos que registró.
--   2. Sin saldo no se registra (SALDO_INSUFICIENTE, 67).
--   3. Un gasto fijo no se paga solo: alguien confirma el monto real y la
--      fecha pasa al siguiente período.
--   4. Anula solo el Dueño, y no si salió de un turno que ya cerró.
--   5. Lo que se sacó desde Caja o Bancos como gasto aparece «sin
--      clasificar»: el total del mes no lo omite.
-- DEPENDE DE: 05, 08, 09, 13, 27 (reverse_entry_on), 35, 66, 67
-- USADO EN:   services/erp/gastoService.ts
-- PROBADO EN: tests/gastos.mjs
-- =====================================================================

insert into public.permissions (code, description)
values ('gasto.registrar', 'Registrar gastos y gastos fijos')
on conflict do nothing;
insert into public.role_permissions (role_code, permission_code)
values ('dueno', 'gasto.registrar'), ('gerente', 'gasto.registrar')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------
alter table public.expense_categories add column if not exists kind text not null default 'otro'
  check (kind in ('fijo', 'variable', 'otro'));

create table if not exists public.recurring_expenses (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies(id),
  category_id   uuid not null references public.expense_categories(id),
  name          text not null check (char_length(name) between 2 and 80),
  amount        numeric(14,2) not null check (amount > 0),     -- aproximado
  every_months  integer not null default 1 check (every_months in (1, 2, 3, 6, 12)),
  due_day       integer not null check (due_day between 1 and 31),
  next_due      date not null,
  archived      boolean not null default false,
  created_by    uuid not null default auth.uid(),
  created_at    timestamptz not null default now()
);
create index if not exists recurring_expenses_due_idx on public.recurring_expenses (company_id, next_due) where not archived;

alter table public.expenses add column if not exists recurring_id uuid references public.recurring_expenses(id);
alter table public.expenses add column if not exists recurring_due date;
alter table public.expenses add column if not exists voided_by uuid;
alter table public.expenses add column if not exists voided_at timestamptz;
alter table public.expenses add column if not exists void_reason text;
create index if not exists expenses_month_idx on public.expenses (company_id, expense_date);
-- El mismo mes de un gasto fijo no se paga dos veces.
create unique index if not exists expenses_recurring_uidx on public.expenses (recurring_id, recurring_due)
  where recurring_id is not null and status = 'confirmado';

alter table public.recurring_expenses enable row level security;
revoke all on public.recurring_expenses from public, anon, authenticated;
-- Se escribe y se lee por las funciones de abajo.
revoke insert, update, delete on public.expense_categories from authenticated, anon;
revoke update (name, archived) on public.expense_categories from authenticated;

-- El 35 dejaba ver a todo el equipo los gastos pagados desde un banco.
drop policy if exists expenses_read on public.expenses;
create policy expenses_read on public.expenses for select to authenticated
  using (app.has_permission(company_id, 'gasto.registrar') or app.has_permission(company_id, 'reportes.ver')
         or (app.is_member(company_id) and created_by = (select auth.uid())));

-- ---------------------------------------------------------------------
-- 2. Categorías de inicio: para las empresas que ya existen y las nuevas
--    (cuando nace su cuenta «Gastos varios», 13).
-- ---------------------------------------------------------------------
create or replace function app.seed_expense_categories(p_company uuid, p_account uuid)
returns void language sql set search_path = '' as $$
  insert into public.expense_categories (company_id, name, kind, ledger_account_id)
  select p_company, x.name, x.kind, p_account
    from (values ('Alquiler', 'fijo'), ('Luz', 'fijo'), ('Agua', 'fijo'), ('Internet y teléfono', 'fijo'),
                 ('Combustible', 'variable'), ('Fletes', 'variable'), ('Bolsas y empaques', 'variable'), ('Limpieza', 'variable'),
                 ('Reparaciones', 'otro'), ('Trámites', 'otro'), ('Otros gastos', 'otro')) as x(name, kind)
  on conflict (company_id, name) do nothing;
$$;

create or replace function app.on_expense_account()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform app.seed_expense_categories(new.company_id, new.id);
  return new;
end;
$$;

drop trigger if exists ledger_accounts_expense_categories on public.ledger_accounts;
create trigger ledger_accounts_expense_categories after insert on public.ledger_accounts
  for each row when (new.system_key = 'gastos_varios') execute function app.on_expense_account();

-- Solo la primera vez: volver a correr este archivo no revive nada.
do $$
declare
  r record;
begin
  for r in select a.company_id, a.id from public.ledger_accounts a
            where a.system_key = 'gastos_varios'
              and not exists (select 1 from public.expense_categories c where c.company_id = a.company_id) loop
    perform app.seed_expense_categories(r.company_id, r.id);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Piezas
-- ---------------------------------------------------------------------
create or replace function app.expense_amount(p_text text)
returns numeric language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(p_text, '') !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' or p_text::numeric <= 0 then
    perform app.fail('GASTO_INVALIDO', 'ingrese un monto mayor a cero');
  end if;
  return round(p_text::numeric, 2);
end;
$$;

create or replace function app.expense_date_of(p_text text, p_default date)
returns date language plpgsql stable set search_path = '' as $$
begin
  if coalesce(p_text, '') = '' then
    return p_default;
  end if;
  return p_text::date;
exception when others then
  perform app.fail('FECHA_INVALIDA', 'no se reconoce');
end;
$$;

-- El día del siguiente pago: el 31 cae en el último día de los meses cortos.
create or replace function app.next_due_date(p_due date, p_every integer, p_day integer)
returns date language sql immutable set search_path = '' as $$
  select m + (least(p_day, extract(day from (m + interval '1 month' - interval '1 day'))::integer) - 1)
    from (select (date_trunc('month', p_due::timestamp) + make_interval(months => p_every))::date as m) x;
$$;

-- La categoría elegida; quien administra los gastos también puede escribir una nueva.
-- {"category_id"} o {"category_name", "kind"}
create or replace function app.expense_category(p_company uuid, p_payload jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id   uuid;
  v_name text := btrim(regexp_replace(coalesce(p_payload->>'category_name', ''), '\s+', ' ', 'g'));
  v_kind text := p_payload->>'kind';
begin
  if v_name = '' then
    select id into v_id from public.expense_categories
     where id = app.try_uuid(p_payload->>'category_id') and company_id = p_company and not archived;
    if v_id is null then
      perform app.fail('CATEGORIA_INVALIDA');
    end if;
    return v_id;
  end if;
  perform app.require_permission(p_company, 'gasto.registrar');
  if char_length(v_name) not between 2 and 40 or v_kind is null or v_kind not in ('fijo', 'variable', 'otro') then
    perform app.fail('GASTO_INVALIDO', 'revise el nombre de la categoría');
  end if;
  perform pg_advisory_xact_lock(hashtext('evi.gastos'), hashtext(p_company::text));
  select id into v_id from public.expense_categories
   where company_id = p_company and lower(name) = lower(v_name) and kind = v_kind and not archived;
  if v_id is not null then
    return v_id;
  end if;
  if exists (select 1 from public.expense_categories where company_id = p_company and lower(name) = lower(v_name)) then
    perform app.fail('CATEGORIA_GASTO_REPETIDA', v_name);
  end if;
  insert into public.expense_categories (company_id, name, kind, ledger_account_id)
  values (p_company, v_name, v_kind, app.account_id(p_company, 'gastos_varios'))
  returning id into v_id;
  return v_id;
end;
$$;

-- De qué cuentas puede pagar un gasto quien pregunta.
create or replace function app.expense_accounts(p_company uuid)
returns table (id uuid, name text, kind text) language sql stable set search_path = '' as $$
  select m.id, m.name, m.kind from public.money_accounts m
   where m.company_id = p_company and not m.archived and m.kind in ('efectivo', 'banco')
     and (app.has_permission(p_company, 'gasto.registrar')
          or exists (select 1 from public.cash_sessions s
                      where s.id = app.money_session(p_company, m.id) and s.opened_by = (select auth.uid())))
   order by m.kind = 'banco', m.name;
$$;

-- ---------------------------------------------------------------------
-- 4. Registrar un gasto
-- p_payload = {"category_id" | "category_name"+"kind", "description", "amount",
--              "money_account_id", "expense_date"?, "receipt"?,
--              "recurring_id"?, "recurring_due"?}
-- ---------------------------------------------------------------------
create or replace function public.register_expense(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_admin    boolean := app.has_permission(p_company, 'gasto.registrar');
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_amount   numeric;
  v_date     date;
  v_text     text := btrim(coalesce(p_payload->>'description', ''));
  v_receipt  text := nullif(btrim(coalesce(p_payload->>'receipt', '')), '');
  v_category uuid;
  v_account  uuid := app.try_uuid(p_payload->>'money_account_id');
  v_session  uuid;
  v_fixed    public.recurring_expenses%rowtype;
  v_entry    uuid;
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not v_admin then
    perform app.require_permission(p_company, 'caja.movimiento');
  end if;
  v_existing := app.idem_begin(p_company, p_key, 'expense', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;

  v_amount := app.expense_amount(p_payload->>'amount');
  v_date := app.expense_date_of(p_payload->>'expense_date', app.gt_today());
  if v_date > app.gt_today() or v_date < app.gt_today() - 365 or (not v_admin and v_date <> app.gt_today()) then
    perform app.fail('FECHA_INVALIDA', case when v_admin then 'desde hace un año hasta hoy' else 'use la de hoy' end);
  end if;
  if char_length(v_text) > 120 or char_length(coalesce(v_receipt, '')) > 40 then
    perform app.fail('GASTO_INVALIDO', 'el detalle es muy largo');
  end if;
  v_category := app.expense_category(p_company, p_payload);
  if v_text = '' then
    select name into v_text from public.expense_categories where id = v_category;
  end if;

  if p_payload->>'recurring_id' is not null then
    perform app.require_permission(p_company, 'gasto.registrar');
    select * into v_fixed from public.recurring_expenses
     where id = app.try_uuid(p_payload->>'recurring_id') and company_id = p_company and not archived for update;
    if v_fixed.id is null then
      perform app.fail('GASTO_FIJO_INVALIDO');
    end if;
    -- Otra persona ya pagó este período: la pantalla estaba desactualizada.
    if v_fixed.next_due::text is distinct from p_payload->>'recurring_due' then
      perform app.fail('GASTO_FIJO_YA_PAGADO', v_fixed.name);
    end if;
  end if;

  if not exists (select 1 from app.expense_accounts(p_company) a where a.id = v_account) then
    perform app.fail(case when v_admin then 'CUENTA_DINERO_INVALIDA' else 'GASTO_SIN_TURNO' end);
  end if;
  perform app.lock_money(p_company, array[v_account]);
  perform app.require_money(p_company, v_account, v_amount);
  v_session := app.money_session(p_company, v_account);

  v_entry := app.post_ledger(p_company, v_date, 'Gasto — ' || v_text, 'expense', v_id, jsonb_build_array(
    jsonb_build_object('account_id', (select ledger_account_id from public.expense_categories where id = v_category), 'debit', v_amount),
    jsonb_build_object('account_id', app.money_ledger_account(p_company, v_account), 'money_account_id', v_account, 'credit', v_amount)));
  insert into public.expenses (id, company_id, category_id, number, status, description, amount, fel_number, expense_date,
                               money_account_id, cash_session_id, ledger_entry_id, idempotency_key, recurring_id, recurring_due)
  values (v_id, p_company, v_category, app.next_number(p_company, 'GAS'), 'confirmado', v_text, v_amount, v_receipt, v_date,
          v_account, v_session, v_entry, p_key, v_fixed.id, v_fixed.next_due);
  -- Con turno abierto, sale del efectivo que se va a contar.
  perform app.note_session_cash(p_company, v_account, false, v_amount, 'Gasto: ' || v_text,
                                (select ledger_account_id from public.expense_categories where id = v_category), v_entry);
  if v_fixed.id is not null then
    perform app.advance_recurring(v_fixed.id);
  end if;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'gasto.registrar', 'expenses', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- Pasa al siguiente período que no esté pagado ya.
create or replace function app.advance_recurring(p_recurring uuid)
returns void language plpgsql set search_path = '' as $$
declare
  r public.recurring_expenses%rowtype;
begin
  select * into r from public.recurring_expenses where id = p_recurring;
  loop
    r.next_due := app.next_due_date(r.next_due, r.every_months, r.due_day);
    exit when not exists (select 1 from public.expenses
                           where recurring_id = r.id and recurring_due = r.next_due and status = 'confirmado');
  end loop;
  update public.recurring_expenses set next_due = r.next_due where id = r.id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Anular (solo el Dueño). Devuelve el monto que volvió a la cuenta.
-- ---------------------------------------------------------------------
create or replace function public.void_expense(p_company uuid, p_expense uuid, p_reason text)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  v_row    public.expenses%rowtype;
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  perform app.require_company_owner(p_company);
  if char_length(v_reason) not between 5 and 200 then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  -- Mismo orden que al registrar: gasto fijo, cuenta y turno.
  select * into v_row from public.expenses where id = p_expense and company_id = p_company;
  perform 1 from public.recurring_expenses where id = v_row.recurring_id for update;
  perform app.lock_money(p_company, array[v_row.money_account_id]);
  select * into v_row from public.expenses where id = p_expense and company_id = p_company for update;
  if v_row.id is null then
    perform app.fail('GASTO_INVALIDO', 'no existe');
  end if;
  if v_row.status <> 'confirmado' then
    perform app.fail('GASTO_YA_ANULADO');
  end if;
  if v_row.cash_session_id is not null then
    perform 1 from public.cash_sessions where id = v_row.cash_session_id and status = 'abierta' for update;
    if not found then
      perform app.fail('TURNO_CERRADO', 'este gasto salió de una caja que ya cerró');
    end if;
  end if;
  perform app.assert_period_open(p_company, v_row.expense_date);
  perform app.reverse_entry_on(v_row.ledger_entry_id, v_row.expense_date, 'Anulación de gasto — ' || v_reason);
  if v_row.cash_session_id is not null then
    insert into public.cash_movements (company_id, session_id, kind, amount, reason, counter_account_id, ledger_entry_id)
    values (p_company, v_row.cash_session_id, 'entrada', v_row.amount, 'Gasto anulado: ' || v_row.description,
            (select ledger_account_id from public.expense_categories where id = v_row.category_id),
            (select id from public.ledger_entries where reverses_id = v_row.ledger_entry_id));
  end if;
  update public.expenses set status = 'anulado', voided_by = auth.uid(), voided_at = now(), void_reason = v_reason
   where id = v_row.id;
  -- Ese período vuelve a quedar por pagar.
  update public.recurring_expenses set next_due = v_row.recurring_due
   where id = v_row.recurring_id and next_due > v_row.recurring_due;
  perform app.audit(p_company, 'gasto.anular', 'expenses', v_row.id::text,
    jsonb_build_object('status', 'confirmado', 'monto', v_row.amount), jsonb_build_object('status', 'anulado'), v_reason);
  return v_row.amount;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Gastos fijos: crear, cambiar o quitar
-- p_payload = {"id"?, "category_id" | "category_name"+"kind", "name",
--              "amount", "next_due", "every_months", "archived"?}
-- ---------------------------------------------------------------------
create or replace function public.save_recurring_expense(p_company uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id     uuid := app.try_uuid(p_payload->>'id');
  v_old    public.recurring_expenses%rowtype;
  v_name   text := btrim(coalesce(p_payload->>'name', ''));
  v_amount numeric;
  v_due    date;
  v_every  integer;
  v_cat    uuid;
begin
  perform app.require_permission(p_company, 'gasto.registrar');
  if p_payload->>'id' is not null then
    select * into v_old from public.recurring_expenses where id = v_id and company_id = p_company for update;
    if v_old.id is null then
      perform app.fail('GASTO_FIJO_INVALIDO');
    end if;
    if p_payload->>'archived' = 'true' then
      update public.recurring_expenses set archived = true where id = v_id;
      perform app.audit(p_company, 'gasto_fijo.quitar', 'recurring_expenses', v_id::text, to_jsonb(v_old), null);
      return v_id;
    end if;
  end if;
  v_amount := app.expense_amount(p_payload->>'amount');
  v_due := app.expense_date_of(p_payload->>'next_due', null);
  if v_due is null or v_due not between app.gt_today() - 60 and app.gt_today() + 400 then
    perform app.fail('FECHA_INVALIDA', 'elija la fecha del próximo pago');
  end if;
  if coalesce(p_payload->>'every_months', '') not in ('1', '2', '3', '6', '12') then
    perform app.fail('GASTO_INVALIDO', 'indique cada cuánto se paga');
  end if;
  v_every := (p_payload->>'every_months')::integer;
  v_cat := app.expense_category(p_company, p_payload);
  if v_name = '' then
    select name into v_name from public.expense_categories where id = v_cat;
  end if;
  if char_length(v_name) not between 2 and 80 then
    perform app.fail('GASTO_INVALIDO', 'revise el nombre');
  end if;
  if v_old.id is null then
    insert into public.recurring_expenses (company_id, category_id, name, amount, every_months, due_day, next_due)
    values (p_company, v_cat, v_name, v_amount, v_every, extract(day from v_due), v_due) returning id into v_id;
  else
    if exists (select 1 from public.expenses where recurring_id = v_id and recurring_due = v_due and status = 'confirmado') then
      perform app.fail('GASTO_FIJO_YA_PAGADO', v_name);
    end if;
    update public.recurring_expenses
       set category_id = v_cat, name = v_name, amount = v_amount, every_months = v_every, next_due = v_due, archived = false,
           -- Sin tocar la fecha se conserva el día: el 31 en febrero se ve como 28.
           due_day = case when v_due = v_old.next_due then v_old.due_day else extract(day from v_due) end
     where id = v_id;
  end if;
  perform app.audit(p_company, 'gasto_fijo.guardar', 'recurring_expenses', v_id::text,
    case when v_old.id is null then null else to_jsonb(v_old) end, p_payload);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. El mes, para la pantalla
-- ---------------------------------------------------------------------
create or replace function public.expenses_month(p_company uuid, p_month date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_admin boolean := app.has_permission(p_company, 'gasto.registrar');
  v_all   boolean := v_admin or app.has_permission(p_company, 'reportes.ver');
  v_cash  boolean := app.has_permission(p_company, 'caja.movimiento');
  v_from  date := date_trunc('month', p_month::timestamp)::date;
  v_to    date;
begin
  if not (v_all or v_cash) then
    perform app.fail('SIN_PERMISO', 'gasto.registrar');
  end if;
  v_to := (v_from + interval '1 month')::date;
  return jsonb_build_object(
    'administra', v_admin, 've_todo', v_all, 'registra', v_admin or v_cash,
    'gastos', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'numero', e.number, 'descripcion', e.description, 'monto', e.amount, 'fecha', e.expense_date,
        'categoria', c.name, 'tipo', c.kind, 'cuenta', m.name, 'comprobante', e.fel_number,
        'registro', coalesce(nullif(u.full_name, ''), 'Equipo'), 'anulado', e.status = 'anulado', 'motivo_anulacion', e.void_reason)
        order by e.expense_date desc, e.created_at desc)
      from public.expenses e
      join public.expense_categories c on c.id = e.category_id
      left join public.money_accounts m on m.id = e.money_account_id
      left join public.user_profiles u on u.id = e.created_by
     where e.company_id = p_company and e.expense_date >= v_from and e.expense_date < v_to
       and e.status in ('confirmado', 'anulado') and (v_all or e.created_by = auth.uid())), '[]'::jsonb),
    -- Lo que salió como gasto desde Caja o Bancos, sin categoría.
    'sin_clasificar', case when not v_all then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object(
        'id', x.id, 'descripcion', x.description, 'monto', x.monto, 'fecha', x.entry_date) order by x.entry_date desc)
      from (select le.id, le.description, le.entry_date, sum(l.debit - l.credit) as monto
              from public.ledger_lines l
              join public.ledger_entries le on le.id = l.entry_id
             where l.company_id = p_company and l.account_id = app.account_id(p_company, 'gastos_varios')
               and le.entry_date >= v_from and le.entry_date < v_to and le.document_type <> 'expense'
             group by le.id) x), '[]'::jsonb) end,
    'fijos', case when not v_all then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'nombre', r.name, 'monto', r.amount, 'cada', r.every_months, 'vence', r.next_due,
        'categoria_id', c.id, 'categoria', c.name) order by r.next_due, r.name)
      from public.recurring_expenses r join public.expense_categories c on c.id = r.category_id
     where r.company_id = p_company and not r.archived), '[]'::jsonb) end,
    'categorias', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nombre', c.name, 'tipo', c.kind) order by c.name)
      from public.expense_categories c where c.company_id = p_company and not c.archived), '[]'::jsonb),
    -- El saldo, solo a quien ya lo ve en Bancos: el cajero cuenta a ciegas.
    'cuentas', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', a.id, 'nombre', a.name, 'tipo', a.kind,
        'saldo', case when app.has_permission(p_company, 'config.editar') then app.money_available(p_company, a.id) end)))
      from app.expense_accounts(p_company) a), '[]'::jsonb));
end;
$$;

-- Lo que toca pagar hasta una fecha: campana y calendario. A quien es del
-- equipo y no los maneja le llega vacío, para no detener sus demás avisos.
create or replace function public.recurring_expenses_due(p_company uuid, p_until date)
returns table (id uuid, name text, amount numeric, next_due date)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'gasto.registrar');
  end if;
  return query
    select r.id, r.name, r.amount, r.next_due from public.recurring_expenses r
     where r.company_id = p_company and not r.archived and r.next_due <= p_until
       and app.has_permission(p_company, 'gasto.registrar')
     order by r.next_due, r.name;
end;
$$;

revoke all on function app.seed_expense_categories(uuid, uuid) from public, anon, authenticated;
revoke all on function app.on_expense_account() from public, anon, authenticated;
revoke all on function app.expense_amount(text) from public, anon, authenticated;
revoke all on function app.expense_date_of(text, date) from public, anon, authenticated;
revoke all on function app.next_due_date(date, integer, integer) from public, anon, authenticated;
revoke all on function app.expense_category(uuid, jsonb) from public, anon, authenticated;
revoke all on function app.expense_accounts(uuid) from public, anon, authenticated;
revoke all on function app.advance_recurring(uuid) from public, anon, authenticated;
revoke execute on function public.register_expense(uuid, uuid, jsonb) from public, anon;
grant execute on function public.register_expense(uuid, uuid, jsonb) to authenticated;
revoke execute on function public.void_expense(uuid, uuid, text) from public, anon;
grant execute on function public.void_expense(uuid, uuid, text) to authenticated;
revoke execute on function public.save_recurring_expense(uuid, jsonb) from public, anon;
grant execute on function public.save_recurring_expense(uuid, jsonb) to authenticated;
revoke execute on function public.expenses_month(uuid, date) from public, anon;
grant execute on function public.expenses_month(uuid, date) to authenticated;
revoke execute on function public.recurring_expenses_due(uuid, date) from public, anon;
grant execute on function public.recurring_expenses_due(uuid, date) to authenticated;

notify pgrst, 'reload schema';
