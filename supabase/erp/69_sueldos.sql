-- =====================================================================
-- 69_sueldos.sql — empleados y sueldos con pago por día, por empresa
--
-- PROPÓSITO: La lista de empleados de cada negocio, qué días trabajó cada
--            uno, cuánto se le debe, sus adelantos y cada pago.
-- POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): paga cada día. Marcar el
--            día de hoy y pagarlo es un solo paso; si no se paga, el día
--            queda pendiente y se suma al siguiente.
-- REGLAS:
--   1. sueldo.pagar (Dueño, y a quien él se lo dé) ve montos y paga.
--      sueldo.asistencia (Gerente) solo marca días: nunca recibe un monto.
--   2. El día guarda lo que se ganaba al marcarlo: subir el sueldo no
--      cambia los días pendientes anteriores.
--   3. Un día pagado no se cambia. Un pago equivocado lo anula el Dueño:
--      el dinero vuelve y los días quedan pendientes.
--   4. Un adelanto es dinero que ya salió: es gasto al entregarlo, y al
--      pagar se resta lo que se decida.
--   5. El nombre y el sueldo no se escriben en el libro, la caja ni la
--      bitácora: esos los lee más gente (35, 12).
--   6. IGSS, bono 14 y aguinaldo no se calculan aquí: falta el contador.
-- OJO:         vuelve a crear expenses_month y expenses_read del 68. Si se
--            corre el 68 otra vez, hay que correr este después.
-- DEPENDE DE: 05, 08, 09, 13, 66, 67, 68
-- USADO EN:   services/erp/sueldoService.ts
-- PROBADO EN: tests/sueldos.mjs
-- =====================================================================

-- Se toma primero para no cruzarse con quien esté leyendo gastos.
lock table public.expenses in access exclusive mode;

insert into public.permissions (code, description)
values ('sueldo.pagar', 'Ver y pagar sueldos'), ('sueldo.asistencia', 'Marcar los días trabajados')
on conflict do nothing;
insert into public.role_permissions (role_code, permission_code)
values ('dueno', 'sueldo.pagar'), ('dueno', 'sueldo.asistencia'), ('gerente', 'sueldo.asistencia')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 1. Tablas: cerradas, solo se usan por las funciones de abajo.
-- ---------------------------------------------------------------------
create table if not exists public.employees (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  name        text not null check (char_length(name) between 2 and 80),
  position    text check (char_length(position) <= 40),
  pay_type    text not null check (pay_type in ('dia', 'quincena', 'mes')),
  amount      numeric(14,2) not null check (amount > 0),
  starts_on   date not null default app.gt_today(),   -- desde cuándo cuenta la quincena o el mes
  archived    boolean not null default false,
  created_by  uuid not null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index if not exists employees_company_idx on public.employees (company_id) where not archived;

create table if not exists public.payroll_payments (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id),
  employee_id  uuid not null references public.employees(id),
  number       text not null,
  kind         text not null check (kind in ('pago', 'adelanto')),
  pay_type     text not null,
  period_from  date not null,
  period_to    date not null,
  days         numeric(5,1) not null default 0,
  base         numeric(14,2) not null check (base >= 0),
  extra        numeric(14,2) not null default 0 check (extra >= 0),
  discount     numeric(14,2) not null default 0 check (discount >= 0),
  total        numeric(14,2) not null check (total >= 0),
  note         text check (char_length(note) <= 120),
  expense_id   uuid references public.expenses(id),     -- null: el adelanto cubrió todo
  status       text not null default 'confirmado' check (status in ('confirmado', 'anulado')),
  void_reason  text,
  created_by   uuid not null default auth.uid(),
  created_at   timestamptz not null default now(),
  unique (company_id, number),
  check (total = base + extra - discount)
);
create index if not exists payroll_payments_employee_idx on public.payroll_payments (employee_id, created_at desc);
create unique index if not exists payroll_payments_expense_uidx on public.payroll_payments (expense_id);
-- La misma quincena o mes no se paga dos veces.
create unique index if not exists payroll_payments_period_uidx on public.payroll_payments (employee_id, period_from)
  where kind = 'pago' and pay_type <> 'dia' and status = 'confirmado';

create table if not exists public.employee_days (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id),
  employee_id  uuid not null references public.employees(id),
  work_date    date not null,
  portion      numeric(2,1) not null check (portion in (0, 0.5, 1)),
  amount       numeric(14,2) not null check (amount >= 0),
  payment_id   uuid references public.payroll_payments(id),
  marked_by    uuid not null default auth.uid(),
  marked_at    timestamptz not null default now(),
  unique (employee_id, work_date)
);
create index if not exists employee_days_payment_idx on public.employee_days (payment_id);

alter table public.employees enable row level security;
alter table public.payroll_payments enable row level security;
alter table public.employee_days enable row level security;
revoke all on public.employees, public.payroll_payments, public.employee_days from public, anon, authenticated;

-- El gasto de un sueldo solo lo ve quien ve sueldos.
alter table public.expenses add column if not exists payroll boolean not null default false;
drop policy if exists expenses_read on public.expenses;
create policy expenses_read on public.expenses for select to authenticated
  using (case when payroll then app.has_permission(company_id, 'sueldo.pagar')
              else app.has_permission(company_id, 'gasto.registrar') or app.has_permission(company_id, 'reportes.ver')
                   or (app.is_member(company_id) and created_by = (select auth.uid())) end);

-- ---------------------------------------------------------------------
-- 2. Piezas
-- ---------------------------------------------------------------------
create or replace function app.require_attendance(p_company uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if not app.has_permission(p_company, 'sueldo.pagar') then
    perform app.require_permission(p_company, 'sueldo.asistencia');
  end if;
end;
$$;

-- Monto que puede ir vacío: cero.
create or replace function app.payroll_amount(p_text text)
returns numeric language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(p_text, '') = '' then
    return 0;
  end if;
  if p_text !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' then
    perform app.fail('SUELDO_INVALIDO', 'ingrese solo números en los montos');
  end if;
  return round(p_text::numeric, 2);
end;
$$;

-- El empleado, apartado: dos pagos a la vez se atienden uno tras otro.
create or replace function app.lock_employee(p_company uuid, p_employee uuid)
returns public.employees language plpgsql set search_path = '' as $$
declare
  v_row public.employees%rowtype;
begin
  select * into v_row from public.employees where id = p_employee and company_id = p_company for update;
  if v_row.id is null then
    perform app.fail('EMPLEADO_INVALIDO');
  end if;
  return v_row;
end;
$$;

-- Lo entregado como adelanto menos lo ya descontado.
create or replace function app.advance_balance(p_employee uuid)
returns numeric language sql stable set search_path = '' as $$
  select coalesce(sum(case when kind = 'adelanto' then total else -discount end), 0)
    from public.payroll_payments where employee_id = p_employee and status = 'confirmado';
$$;

create or replace function app.pay_period(p_type text, p_date date, out desde date, out hasta date)
language plpgsql immutable set search_path = '' as $$
declare
  v_month date := date_trunc('month', p_date::timestamp)::date;
begin
  desde := v_month;
  hasta := (v_month + interval '1 month' - interval '1 day')::date;
  if p_type = 'quincena' and extract(day from p_date) <= 15 then
    hasta := v_month + 14;
  elsif p_type = 'quincena' then
    desde := v_month + 15;
  end if;
end;
$$;

-- La quincena o el mes que toca pagar. Vacío: ya está pagado hasta hoy.
create or replace function app.next_pay_period(p_employee uuid, out desde date, out hasta date)
language plpgsql stable set search_path = '' as $$
declare
  e public.employees%rowtype;
begin
  select * into e from public.employees where id = p_employee;
  select x.desde, x.hasta into desde, hasta from app.pay_period(e.pay_type, e.starts_on) x;
  -- Al pasar de quincena a mes, lo ya pagado tampoco se repite.
  while exists (select 1 from public.payroll_payments p
                 where p.employee_id = p_employee and p.kind = 'pago' and p.pay_type <> 'dia' and p.status = 'confirmado'
                   and p.period_from <= hasta and p.period_to >= desde) loop
    select x.desde, x.hasta into desde, hasta from app.pay_period(e.pay_type, hasta + 1) x;
  end loop;
  if desde > app.gt_today() then
    desde := null;
    hasta := null;
  end if;
end;
$$;

-- Anota un día. p_portion null lo deja sin marcar.
create or replace function app.set_employee_day(p_employee public.employees, p_date date, p_portion numeric)
returns void language plpgsql set search_path = '' as $$
begin
  if p_employee.archived or p_employee.pay_type <> 'dia' then
    perform app.fail('EMPLEADO_INVALIDO');
  end if;
  if p_portion is not null and p_portion not in (0, 0.5, 1) then
    perform app.fail('SUELDO_INVALIDO', 'elija día completo, medio día o no vino');
  end if;
  if p_date is null or p_date > app.gt_today() or p_date < app.gt_today() - 60 then
    perform app.fail('FECHA_INVALIDA', 'desde hace 60 días hasta hoy');
  end if;
  if exists (select 1 from public.employee_days where employee_id = p_employee.id and work_date = p_date and payment_id is not null) then
    perform app.fail('DIA_YA_PAGADO', p_employee.name);
  end if;
  if p_portion is null then
    delete from public.employee_days where employee_id = p_employee.id and work_date = p_date;
    return;
  end if;
  insert into public.employee_days (company_id, employee_id, work_date, portion, amount)
  values (p_employee.company_id, p_employee.id, p_date, p_portion, round(p_employee.amount * p_portion, 2))
  on conflict (employee_id, work_date) do update
    set portion = excluded.portion, amount = excluded.amount, marked_by = auth.uid(), marked_at = now()
    -- Tocar lo mismo no cambia el monto con que se marcó.
    where employee_days.portion <> excluded.portion;
end;
$$;

create or replace function app.payroll_category(p_company uuid)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.expense_categories (company_id, name, kind, ledger_account_id)
  values (p_company, 'Sueldos', 'fijo', app.account_id(p_company, 'gastos_varios'))
  on conflict (company_id, name) do nothing;
  select id into v_id from public.expense_categories where company_id = p_company and name = 'Sueldos';
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Empleados: crear, cambiar o quitar
-- p_payload = {"id"?, "name", "position", "pay_type", "amount", "starts_on"?, "archived"?}
-- ---------------------------------------------------------------------
create or replace function public.save_employee(p_company uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_old    public.employees%rowtype;
  v_id     uuid;
  v_name   text := btrim(regexp_replace(coalesce(p_payload->>'name', ''), '\s+', ' ', 'g'));
  v_pos    text := nullif(btrim(coalesce(p_payload->>'position', '')), '');
  v_type   text := coalesce(p_payload->>'pay_type', '');
  v_amount numeric;
  v_start  date;
  v_quita  boolean := coalesce(p_payload->>'archived', '') = 'true';
begin
  perform app.require_permission(p_company, 'sueldo.pagar');
  if p_payload->>'id' is not null then
    v_old := app.lock_employee(p_company, app.try_uuid(p_payload->>'id'));
    -- Con días por pagar no se quita ni cambia de forma de pago: se perderían.
    if (v_quita or v_type <> v_old.pay_type)
       and exists (select 1 from public.employee_days where employee_id = v_old.id and payment_id is null and amount > 0) then
      perform app.fail('EMPLEADO_CON_DIAS', v_old.name);
    end if;
  end if;
  if v_quita and v_old.id is not null then
    update public.employees set archived = true where id = v_old.id;
    perform app.audit(p_company, 'empleado.quitar', 'employees', v_old.id::text);
    return v_old.id;
  end if;
  if char_length(v_name) not between 2 and 80 or char_length(coalesce(v_pos, '')) > 40 then
    perform app.fail('SUELDO_INVALIDO', 'revise el nombre y el puesto');
  end if;
  if v_type not in ('dia', 'quincena', 'mes') then
    perform app.fail('SUELDO_INVALIDO', 'elija cómo se le paga');
  end if;
  v_amount := app.payroll_amount(p_payload->>'amount');
  if v_amount <= 0 then
    perform app.fail('SUELDO_INVALIDO', 'ingrese cuánto gana');
  end if;
  v_start := app.expense_date_of(p_payload->>'starts_on', case when v_type = v_old.pay_type then v_old.starts_on else app.gt_today() end);
  if v_start is distinct from v_old.starts_on and v_start not between app.gt_today() - 62 and app.gt_today() + 62 then
    perform app.fail('FECHA_INVALIDA', 'use una fecha cercana a hoy');
  end if;
  -- Sin contar a los que ya no trabajan.
  perform pg_advisory_xact_lock(hashtext('evi.empleados'), hashtext(p_company::text));
  if exists (select 1 from public.employees
              where company_id = p_company and not archived and lower(name) = lower(v_name) and id is distinct from v_old.id) then
    perform app.fail('EMPLEADO_REPETIDO', v_name);
  end if;
  if v_old.id is null then
    insert into public.employees (company_id, name, position, pay_type, amount, starts_on)
    values (p_company, v_name, v_pos, v_type, v_amount, v_start) returning id into v_id;
  else
    v_id := v_old.id;
    update public.employees set name = v_name, position = v_pos, pay_type = v_type, amount = v_amount, starts_on = v_start, archived = false
     where id = v_id;
  end if;
  perform app.audit(p_company, 'empleado.guardar', 'employees', v_id::text, null,
    jsonb_build_object('nuevo', v_old.id is null, 'cambio_sueldo', v_old.id is not null and v_old.amount <> v_amount));
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Marcar un día: '1', '0.5', '0' (no vino) o vacío para quitar la marca
-- ---------------------------------------------------------------------
create or replace function public.mark_employee_day(p_company uuid, p_employee uuid, p_date date, p_portion numeric)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_attendance(p_company);
  perform app.set_employee_day(app.lock_employee(p_company, p_employee), p_date, p_portion);
  perform app.audit(p_company, 'empleado.dia', 'employees', p_employee::text, null,
                    jsonb_build_object('fecha', p_date, 'parte', p_portion));
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Pagar o dar un adelanto
-- pago     = {"employee_id", "kind": "pago", "money_account_id", "base",
--             "today_portion"?, "days"? ["2026-12-30", …], "period_from"?,
--             "extra"?, "discount"?, "note"?}
-- adelanto = {"employee_id", "kind": "adelanto", "money_account_id", "amount", "note"?}
-- base: lo que la pantalla mostró; si ya no coincide, no se paga.
-- ---------------------------------------------------------------------
create or replace function public.pay_employee(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_hoy      date := app.gt_today();
  e          public.employees%rowtype;
  v_kind     text := p_payload->>'kind';
  v_account  uuid := app.try_uuid(p_payload->>'money_account_id');
  v_note     text := nullif(btrim(coalesce(p_payload->>'note', '')), '');
  v_dates    date[];
  v_days     numeric := 0;
  v_base     numeric;
  v_extra    numeric := 0;
  v_discount numeric := 0;
  v_from     date := v_hoy;
  v_to       date := v_hoy;
  v_expense  uuid;
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  perform app.require_permission(p_company, 'sueldo.pagar');
  v_existing := app.idem_begin(p_company, p_key, 'payroll', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  e := app.lock_employee(p_company, app.try_uuid(p_payload->>'employee_id'));
  if e.archived then
    perform app.fail('EMPLEADO_INVALIDO');
  end if;
  if char_length(coalesce(v_note, '')) > 120 then
    perform app.fail('SUELDO_INVALIDO', 'la nota es muy larga');
  end if;

  if v_kind = 'adelanto' then
    v_base := app.payroll_amount(p_payload->>'amount');
    if v_base <= 0 then
      perform app.fail('SUELDO_INVALIDO', 'ingrese el monto del adelanto');
    end if;
  elsif v_kind = 'pago' then
    if e.pay_type = 'dia' then
      if coalesce(p_payload->>'today_portion', '') <> '' then
        if p_payload->>'today_portion' not in ('0.5', '1') then
          perform app.fail('SUELDO_INVALIDO', 'elija día completo o medio día');
        end if;
        perform app.set_employee_day(e, v_hoy, (p_payload->>'today_portion')::numeric);
      end if;
      select array_agg(app.expense_date_of(x, null)) into v_dates
        from jsonb_array_elements_text(case when jsonb_typeof(p_payload->'days') = 'array' then p_payload->'days' else '[]'::jsonb end) x;
      select sum(amount), sum(portion), min(work_date), max(work_date) into v_base, v_days, v_from, v_to
        from public.employee_days
       where employee_id = e.id and payment_id is null and amount > 0 and work_date = any(v_dates);
    else
      select x.desde, x.hasta into v_from, v_to from app.next_pay_period(e.id) x;
      if v_from is not null and v_from::text is distinct from p_payload->>'period_from' then
        perform app.fail('SUELDO_CAMBIO', e.name);
      end if;
      v_base := case when v_from is not null then e.amount end;
    end if;
    if v_base is null then
      perform app.fail('SUELDO_SIN_PENDIENTE', e.name);
    end if;
    -- Otra persona pagó o cambió algo mientras la hoja estaba abierta.
    if v_base <> app.payroll_amount(p_payload->>'base') then
      perform app.fail('SUELDO_CAMBIO', e.name);
    end if;
    v_extra := app.payroll_amount(p_payload->>'extra');
    v_discount := app.payroll_amount(p_payload->>'discount');
    if v_discount > app.advance_balance(e.id) or v_discount > v_base + v_extra then
      perform app.fail('ADELANTO_EXCEDIDO', e.name);
    end if;
  else
    perform app.fail('SUELDO_INVALIDO', 'elija pago o adelanto');
  end if;

  if v_base + v_extra - v_discount > 0 then
    v_expense := app.register_payroll_expense(p_company, v_account, v_base + v_extra - v_discount, v_kind);
  end if;
  insert into public.payroll_payments (id, company_id, employee_id, number, kind, pay_type, period_from, period_to, days,
                                       base, extra, discount, total, note, expense_id)
  values (v_id, p_company, e.id, app.next_number(p_company, 'SUE'), v_kind, e.pay_type, v_from, v_to, v_days,
          v_base, v_extra, v_discount, v_base + v_extra - v_discount, v_note, v_expense);
  if v_kind = 'pago' and e.pay_type = 'dia' then
    update public.employee_days set payment_id = v_id
     where employee_id = e.id and payment_id is null and amount > 0 and work_date = any(v_dates);
  end if;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'sueldo.' || v_kind, 'payroll_payments', v_id::text);
  return v_id;
end;
$$;

-- El dinero que sale: queda en Gastos como «Sueldos», sin nombre.
create or replace function app.register_payroll_expense(p_company uuid, p_account uuid, p_amount numeric, p_kind text)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id      uuid := gen_random_uuid();
  v_cat     uuid := app.payroll_category(p_company);
  v_ledger  uuid;
  v_text    text := case when p_kind = 'adelanto' then 'Adelanto de sueldo' else 'Sueldo' end;
  v_session uuid;
  v_entry   uuid;
begin
  if not exists (select 1 from public.money_accounts
                  where id = p_account and company_id = p_company and not archived and kind in ('efectivo', 'banco')) then
    perform app.fail('CUENTA_DINERO_INVALIDA');
  end if;
  perform app.lock_money(p_company, array[p_account]);
  perform app.require_money(p_company, p_account, p_amount);
  v_session := app.money_session(p_company, p_account);
  select ledger_account_id into v_ledger from public.expense_categories where id = v_cat;
  v_entry := app.post_ledger(p_company, app.gt_today(), 'Gasto — ' || v_text, 'expense', v_id, jsonb_build_array(
    jsonb_build_object('account_id', v_ledger, 'debit', p_amount),
    jsonb_build_object('account_id', app.money_ledger_account(p_company, p_account), 'money_account_id', p_account, 'credit', p_amount)));
  insert into public.expenses (id, company_id, category_id, number, status, description, amount, expense_date,
                               money_account_id, cash_session_id, ledger_entry_id, payroll)
  values (v_id, p_company, v_cat, app.next_number(p_company, 'GAS'), 'confirmado', v_text, p_amount, app.gt_today(),
          p_account, v_session, v_entry, true);
  perform app.note_session_cash(p_company, p_account, false, p_amount, 'Gasto: ' || v_text, v_ledger, v_entry);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Anular (solo el Dueño): el dinero vuelve y los días quedan pendientes
-- ---------------------------------------------------------------------
create or replace function app.release_payroll(p_payment uuid, p_reason text)
returns void language plpgsql set search_path = '' as $$
declare
  p public.payroll_payments%rowtype;
begin
  select * into p from public.payroll_payments where id = p_payment;
  perform app.lock_employee(p.company_id, p.employee_id);
  if p.kind = 'adelanto' and app.advance_balance(p.employee_id) < p.total then
    perform app.fail('ADELANTO_YA_DESCONTADO');
  end if;
  update public.payroll_payments set status = 'anulado', void_reason = p_reason where id = p.id;
  update public.employee_days set payment_id = null where payment_id = p.id;
end;
$$;

-- También cuando el gasto se anula desde la pantalla de Gastos.
create or replace function app.on_payroll_expense_void()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_payment uuid;
begin
  select id into v_payment from public.payroll_payments where expense_id = new.id and status = 'confirmado';
  if v_payment is not null then
    perform app.release_payroll(v_payment, new.void_reason);
  end if;
  return new;
end;
$$;
drop trigger if exists expenses_payroll_void on public.expenses;
create trigger expenses_payroll_void after update of status on public.expenses
  for each row when (new.payroll and old.status = 'confirmado' and new.status = 'anulado')
  execute function app.on_payroll_expense_void();

create or replace function public.void_payroll_payment(p_company uuid, p_payment uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.payroll_payments%rowtype;
begin
  perform app.require_company_owner(p_company);
  if char_length(btrim(coalesce(p_reason, ''))) not between 5 and 200 then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  select * into p from public.payroll_payments where id = p_payment and company_id = p_company;
  if p.id is null then
    perform app.fail('SUELDO_INVALIDO', 'ese pago no existe');
  end if;
  perform app.lock_employee(p_company, p.employee_id);
  select * into p from public.payroll_payments where id = p_payment;
  if p.status <> 'confirmado' then
    perform app.fail('PAGO_YA_ANULADO');
  end if;
  if p.expense_id is null then
    perform app.release_payroll(p.id, btrim(p_reason));
  else
    perform public.void_expense(p_company, p.expense_id, p_reason);
  end if;
  perform app.audit(p_company, 'sueldo.anular', 'payroll_payments', p.id::text, null, null, btrim(p_reason));
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Lo que muestra la pantalla
-- ---------------------------------------------------------------------
create or replace function public.payroll_board(p_company uuid, p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_paga boolean := app.has_permission(p_company, 'sueldo.pagar');
  v_mes  date := date_trunc('month', app.gt_today()::timestamp)::date;
begin
  perform app.require_attendance(p_company);
  return jsonb_build_object(
    'paga', v_paga,
    'empleados', coalesce((select jsonb_agg(
        jsonb_build_object('id', e.id, 'nombre', e.name, 'puesto', e.position, 'forma', e.pay_type,
          'parte', d.portion, 'dia_pagado', d.payment_id is not null)
        -- Los montos solo salen de la base para quien paga.
        || case when not v_paga then '{}'::jsonb else jsonb_build_object(
          'monto', e.amount, 'inicio', e.starts_on, 'adelanto', app.advance_balance(e.id),
          'dias', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.work_date, 'parte', x.portion, 'monto', x.amount) order by x.work_date)
                              from public.employee_days x where x.employee_id = e.id and x.payment_id is null and x.amount > 0), '[]'::jsonb),
          'periodo', case when e.pay_type = 'dia' then null else
            (select case when n.desde is not null then jsonb_build_object('desde', n.desde, 'hasta', n.hasta) end from app.next_pay_period(e.id) n) end) end
        order by e.name)
      from public.employees e
      left join public.employee_days d on d.employee_id = e.id and d.work_date = p_date
     where e.company_id = p_company and not e.archived and (v_paga or e.pay_type = 'dia')), '[]'::jsonb),
    'pagado_mes', case when v_paga then (select coalesce(sum(p.total), 0) from public.payroll_payments p
       where p.company_id = p_company and p.status = 'confirmado' and (p.created_at at time zone 'America/Guatemala')::date >= v_mes) end,
    'cuentas', case when not v_paga then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', m.id, 'nombre', m.name, 'tipo', m.kind,
        'saldo', case when app.has_permission(p_company, 'config.editar') then app.money_available(p_company, m.id) end)) order by m.kind = 'banco', m.name)
      from public.money_accounts m
     where m.company_id = p_company and not m.archived and m.kind in ('efectivo', 'banco')), '[]'::jsonb) end);
end;
$$;

-- Los pagos y adelantos de un empleado, del más reciente al más viejo.
create or replace function public.employee_payments(p_company uuid, p_employee uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'sueldo.pagar');
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'numero', p.number, 'clase', p.kind, 'forma', p.pay_type, 'fecha', (p.created_at at time zone 'America/Guatemala')::date,
      'desde', p.period_from, 'hasta', p.period_to, 'dias', p.days, 'base', p.base, 'extra', p.extra, 'descuento', p.discount,
      'total', p.total, 'nota', p.note, 'cuenta', p.account, 'anulado', p.status = 'anulado', 'motivo_anulacion', p.void_reason)
      order by p.created_at desc)
    from (select y.*, m.name as account from public.payroll_payments y
            left join public.expenses x on x.id = y.expense_id
            left join public.money_accounts m on m.id = x.money_account_id
           where y.company_id = p_company and y.employee_id = p_employee
           order by y.created_at desc limit 100) p), '[]'::jsonb);
end;
$$;

-- La del 68, sin mostrar sueldos a quien no los ve. «sueldos_ocultos» avisa
-- que el total no los incluye.
create or replace function public.expenses_month(p_company uuid, p_month date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_admin boolean := app.has_permission(p_company, 'gasto.registrar');
  v_all   boolean := v_admin or app.has_permission(p_company, 'reportes.ver');
  v_cash  boolean := app.has_permission(p_company, 'caja.movimiento');
  v_paga  boolean := app.has_permission(p_company, 'sueldo.pagar');
  v_from  date := date_trunc('month', p_month::timestamp)::date;
  v_to    date;
begin
  if not (v_all or v_cash) then
    perform app.fail('SIN_PERMISO', 'gasto.registrar');
  end if;
  v_to := (v_from + interval '1 month')::date;
  return jsonb_build_object(
    'administra', v_admin, 've_todo', v_all, 'registra', v_admin or v_cash,
    'sueldos_ocultos', v_all and not v_paga and exists (select 1 from public.expenses e
       where e.company_id = p_company and e.payroll and e.status = 'confirmado' and e.expense_date >= v_from and e.expense_date < v_to),
    'gastos', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'numero', e.number, 'descripcion', e.description || coalesce(' — ' || w.name, ''), 'monto', e.amount, 'fecha', e.expense_date,
        'categoria', c.name, 'tipo', c.kind, 'cuenta', m.name, 'comprobante', e.fel_number,
        'registro', coalesce(nullif(u.full_name, ''), 'Equipo'), 'anulado', e.status = 'anulado', 'motivo_anulacion', e.void_reason)
        order by e.expense_date desc, e.created_at desc)
      from public.expenses e
      join public.expense_categories c on c.id = e.category_id
      left join public.money_accounts m on m.id = e.money_account_id
      left join public.user_profiles u on u.id = e.created_by
      left join public.payroll_payments p on p.expense_id = e.id
      left join public.employees w on w.id = p.employee_id
     where e.company_id = p_company and e.expense_date >= v_from and e.expense_date < v_to
       and e.status in ('confirmado', 'anulado')
       and case when e.payroll then v_paga else v_all or e.created_by = auth.uid() end), '[]'::jsonb),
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

revoke all on function app.require_attendance(uuid) from public, anon, authenticated;
revoke all on function app.payroll_amount(text) from public, anon, authenticated;
revoke all on function app.lock_employee(uuid, uuid) from public, anon, authenticated;
revoke all on function app.advance_balance(uuid) from public, anon, authenticated;
revoke all on function app.pay_period(text, date) from public, anon, authenticated;
revoke all on function app.next_pay_period(uuid) from public, anon, authenticated;
revoke all on function app.set_employee_day(public.employees, date, numeric) from public, anon, authenticated;
revoke all on function app.payroll_category(uuid) from public, anon, authenticated;
revoke all on function app.register_payroll_expense(uuid, uuid, numeric, text) from public, anon, authenticated;
revoke all on function app.release_payroll(uuid, text) from public, anon, authenticated;
revoke all on function app.on_payroll_expense_void() from public, anon, authenticated;
revoke execute on function public.save_employee(uuid, jsonb) from public, anon;
grant execute on function public.save_employee(uuid, jsonb) to authenticated;
revoke execute on function public.mark_employee_day(uuid, uuid, date, numeric) from public, anon;
grant execute on function public.mark_employee_day(uuid, uuid, date, numeric) to authenticated;
revoke execute on function public.pay_employee(uuid, uuid, jsonb) from public, anon;
grant execute on function public.pay_employee(uuid, uuid, jsonb) to authenticated;
revoke execute on function public.void_payroll_payment(uuid, uuid, text) from public, anon;
grant execute on function public.void_payroll_payment(uuid, uuid, text) to authenticated;
revoke execute on function public.payroll_board(uuid, date) from public, anon;
grant execute on function public.payroll_board(uuid, date) to authenticated;
revoke execute on function public.employee_payments(uuid, uuid) from public, anon;
grant execute on function public.employee_payments(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
