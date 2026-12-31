-- =====================================================================
-- 70_entrada_salida.sql — entrada y salida del empleado, y pago por hora
--
-- PROPÓSITO: Que cada empleado marque su entrada y su salida con su propio
--            usuario, comprobando que está en el negocio, y que de ahí
--            salgan sus horas y sus días.
-- POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): si solo lo lleva el
--            Gerente, se puede dejar de pagar a alguien o perder el dato.
--            Cada negocio hace su trato: por hora, día, quincena o mes.
-- REGLAS:
--   1. La hora es la de la base, no la del teléfono.
--   2. Estar fuera o no dar la ubicación no impide marcar: queda señalado.
--      El GPS falla bajo techo y nadie debe perder su día por eso.
--   3. Se guarda la distancia al negocio, no las coordenadas del empleado.
--   4. Por día: al completar su jornada (15 min de tolerancia) el día se
--      marca solo. Si trabajó menos, queda «por revisar»: no se decide solo.
--      Por hora: cada salida suma sus minutos.
--   5. Corregir una jornada pide motivo y guarda la hora original. Nadie
--      corrige la suya, salvo quien paga.
--   6. El empleado ve solo lo suyo y confirma que recibió cada pago.
-- OJO:         vuelve a crear funciones del 69. Si se corre el 69 otra vez,
--            hay que correr este después.
-- DEPENDE DE: 01, 66, 68, 69
-- USADO EN:   services/erp/jornadaService.ts, services/erp/sueldoService.ts
-- PROBADO EN: tests/entrada_salida.mjs
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tablas: cerradas, solo se usan por las funciones de abajo.
-- ---------------------------------------------------------------------
alter table public.employees add column if not exists user_id uuid references auth.users(id);
alter table public.employees add column if not exists day_hours numeric(3,1) not null default 8 check (day_hours between 1 and 16);
alter table public.employees drop constraint if exists employees_pay_type_check;
alter table public.employees add constraint employees_pay_type_check check (pay_type in ('hora', 'dia', 'quincena', 'mes'));
create unique index if not exists employees_user_uidx on public.employees (company_id, user_id) where user_id is not null and not archived;

-- Dónde queda el negocio.
create table if not exists public.work_places (
  company_id  uuid primary key references public.companies(id),
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  radius      integer not null check (radius between 50 and 1000),   -- metros
  updated_by  uuid not null default auth.uid(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.work_shifts (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references public.companies(id),
  employee_id     uuid not null references public.employees(id),
  work_date       date not null,
  started_at      timestamptz not null,
  ended_at        timestamptz,
  minutes         integer check (minutes >= 0),
  -- dentro, fuera, sin_ubicacion (no la dio), sin_lugar (el negocio no la fijó), a_mano
  start_place     text not null check (start_place in ('dentro', 'fuera', 'sin_ubicacion', 'sin_lugar', 'a_mano')),
  start_distance  integer,
  end_place       text check (end_place in ('dentro', 'fuera', 'sin_ubicacion', 'sin_lugar', 'a_mano')),
  end_distance    integer,
  forgotten       boolean not null default false,    -- no marcó su salida
  removed         boolean not null default false,
  original        jsonb,                             -- horas antes de la primera corrección
  corrected_by    uuid,
  corrected_at    timestamptz,
  reason          text check (char_length(reason) <= 200),
  created_at      timestamptz not null default now(),
  check (ended_at is null or ended_at > started_at)
);
create index if not exists work_shifts_employee_idx on public.work_shifts (employee_id, work_date);
create unique index if not exists work_shifts_open_uidx on public.work_shifts (employee_id) where ended_at is null and not forgotten and not removed;

-- Las comprobaciones mientras EVI está abierto.
create table if not exists public.work_checks (
  id          bigint generated always as identity primary key,
  company_id  uuid not null references public.companies(id),
  shift_id    uuid not null references public.work_shifts(id),
  place       text not null,
  distance    integer,
  checked_at  timestamptz not null default now()
);
create index if not exists work_checks_shift_idx on public.work_checks (shift_id, checked_at);

alter table public.work_places enable row level security;
alter table public.work_shifts enable row level security;
alter table public.work_checks enable row level security;
revoke all on public.work_places, public.work_shifts, public.work_checks from public, anon, authenticated;

-- Por hora hay un renglón por jornada; por día, uno por fecha.
alter table public.employee_days add column if not exists shift_id uuid references public.work_shifts(id);
alter table public.employee_days add column if not exists minutes integer;
alter table public.employee_days add column if not exists auto boolean not null default false;   -- lo marcó la jornada
alter table public.employee_days drop constraint if exists employee_days_employee_id_work_date_key;
create unique index if not exists employee_days_date_uidx on public.employee_days (employee_id, work_date) where shift_id is null;
create unique index if not exists employee_days_shift_uidx on public.employee_days (shift_id) where shift_id is not null;

alter table public.payroll_payments add column if not exists minutes integer not null default 0;
alter table public.payroll_payments add column if not exists received_at timestamptz;
drop index if exists public.payroll_payments_period_uidx;
create unique index payroll_payments_period_uidx on public.payroll_payments (employee_id, period_from)
  where kind = 'pago' and pay_type in ('quincena', 'mes') and status = 'confirmado';

-- ---------------------------------------------------------------------
-- 2. Funciones del 69 con el pago por hora y el usuario del empleado
-- ---------------------------------------------------------------------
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
    delete from public.employee_days where employee_id = p_employee.id and work_date = p_date and shift_id is null;
    return;
  end if;
  insert into public.employee_days (company_id, employee_id, work_date, portion, amount)
  values (p_employee.company_id, p_employee.id, p_date, p_portion, round(p_employee.amount * p_portion, 2))
  on conflict (employee_id, work_date) where shift_id is null do update
    set portion = excluded.portion, amount = excluded.amount, marked_by = auth.uid(), marked_at = now(), auto = false
    -- Tocar lo mismo no cambia el monto con que se marcó.
    where employee_days.portion <> excluded.portion or employee_days.auto;
end;
$$;

create or replace function app.next_pay_period(p_employee uuid, out desde date, out hasta date)
language plpgsql stable set search_path = '' as $$
declare
  e public.employees%rowtype;
begin
  select * into e from public.employees where id = p_employee;
  select x.desde, x.hasta into desde, hasta from app.pay_period(e.pay_type, e.starts_on) x;
  -- Al pasar de quincena a mes, lo ya pagado tampoco se repite.
  while exists (select 1 from public.payroll_payments p
                 where p.employee_id = p_employee and p.kind = 'pago' and p.pay_type in ('quincena', 'mes') and p.status = 'confirmado'
                   and p.period_from <= hasta and p.period_to >= desde) loop
    select x.desde, x.hasta into desde, hasta from app.pay_period(e.pay_type, hasta + 1) x;
  end loop;
  if desde > app.gt_today() then
    desde := null;
    hasta := null;
  end if;
end;
$$;

-- También {"user_id"?, "day_hours"?}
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
  v_user   uuid;
  v_hours  numeric;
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
    if (v_quita or v_type <> v_old.pay_type)
       and exists (select 1 from public.work_shifts where employee_id = v_old.id and ended_at is null and not removed) then
      perform app.fail('EMPLEADO_EN_JORNADA', v_old.name);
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
  if v_type not in ('hora', 'dia', 'quincena', 'mes') then
    perform app.fail('SUELDO_INVALIDO', 'elija cómo se le paga');
  end if;
  v_amount := app.payroll_amount(p_payload->>'amount');
  if v_amount <= 0 then
    perform app.fail('SUELDO_INVALIDO', 'ingrese cuánto gana');
  end if;
  if coalesce(p_payload->>'day_hours', '') <> '' and p_payload->>'day_hours' !~ '^[0-9]{1,2}(\.5)?$' then
    perform app.fail('SUELDO_INVALIDO', 'revise las horas del día completo');
  end if;
  v_hours := coalesce(nullif(p_payload->>'day_hours', '')::numeric, v_old.day_hours, 8);
  if v_hours not between 1 and 16 then
    perform app.fail('SUELDO_INVALIDO', 'revise las horas del día completo');
  end if;
  -- Sin la llave se conserva el usuario; con la llave vacía se desvincula.
  v_user := case when p_payload ? 'user_id' then app.try_uuid(p_payload->>'user_id') else v_old.user_id end;
  if v_user is not null and v_user is distinct from v_old.user_id and not exists (
       select 1 from public.company_members where company_id = p_company and user_id = v_user and active and (valid_until is null or valid_until > now())) then
    perform app.fail('SUELDO_INVALIDO', 'ese usuario no es del equipo');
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
  if v_user is not null and exists (select 1 from public.employees
              where company_id = p_company and not archived and user_id = v_user and id is distinct from v_old.id) then
    perform app.fail('USUARIO_YA_VINCULADO');
  end if;
  if v_old.id is null then
    insert into public.employees (company_id, name, position, pay_type, amount, starts_on, user_id, day_hours)
    values (p_company, v_name, v_pos, v_type, v_amount, v_start, v_user, v_hours) returning id into v_id;
  else
    v_id := v_old.id;
    update public.employees set name = v_name, position = v_pos, pay_type = v_type, amount = v_amount, starts_on = v_start, user_id = v_user, day_hours = v_hours, archived = false
     where id = v_id;
  end if;
  perform app.audit(p_company, 'empleado.guardar', 'employees', v_id::text, null,
    jsonb_build_object('nuevo', v_old.id is null, 'cambio_sueldo', v_old.id is not null and v_old.amount <> v_amount));
  return v_id;
end;
$$;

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
  v_minutes  integer := 0;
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
    if e.pay_type in ('hora', 'dia') then
      if e.pay_type = 'dia' and coalesce(p_payload->>'today_portion', '') <> '' then
        if p_payload->>'today_portion' not in ('0.5', '1') then
          perform app.fail('SUELDO_INVALIDO', 'elija día completo o medio día');
        end if;
        perform app.set_employee_day(e, v_hoy, (p_payload->>'today_portion')::numeric);
      end if;
      select array_agg(app.expense_date_of(x, null)) into v_dates
        from jsonb_array_elements_text(case when jsonb_typeof(p_payload->'days') = 'array' then p_payload->'days' else '[]'::jsonb end) x;
      select sum(amount), case when e.pay_type = 'hora' then count(distinct work_date) else sum(portion) end,
             coalesce(sum(minutes), 0), min(work_date), max(work_date) into v_base, v_days, v_minutes, v_from, v_to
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
  insert into public.payroll_payments (id, company_id, employee_id, number, kind, pay_type, period_from, period_to, days, minutes,
                                       base, extra, discount, total, note, expense_id)
  values (v_id, p_company, e.id, app.next_number(p_company, 'SUE'), v_kind, e.pay_type, v_from, v_to, v_days, v_minutes,
          v_base, v_extra, v_discount, v_base + v_extra - v_discount, v_note, v_expense);
  if v_kind = 'pago' and e.pay_type in ('hora', 'dia') then
    update public.employee_days set payment_id = v_id
     where employee_id = e.id and payment_id is null and amount > 0 and work_date = any(v_dates);
  end if;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'sueldo.' || v_kind, 'payroll_payments', v_id::text);
  return v_id;
end;
$$;

create or replace function public.mark_employee_day(p_company uuid, p_employee uuid, p_date date, p_portion numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.employees%rowtype;
begin
  perform app.require_attendance(p_company);
  e := app.lock_employee(p_company, p_employee);
  perform app.not_own_attendance(p_company, e.user_id);
  perform app.set_employee_day(e, p_date, p_portion);
  perform app.audit(p_company, 'empleado.dia', 'employees', p_employee::text, null,
                    jsonb_build_object('fecha', p_date, 'parte', p_portion));
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Piezas de la jornada
-- ---------------------------------------------------------------------
create or replace function app.not_own_attendance(p_company uuid, p_user uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if p_user = auth.uid() and not app.has_permission(p_company, 'sueldo.pagar') then
    perform app.fail('JORNADA_PROPIA');
  end if;
end;
$$;

-- ¿Está en el negocio? El margen del GPS cuenta a su favor, hasta 100 m.
create or replace function app.check_place(p_company uuid, p_payload jsonb, out place text, out distance integer)
language plpgsql stable set search_path = '' as $$
declare
  w      public.work_places%rowtype;
  c_num  constant text := '^-?[0-9]{1,6}(\.[0-9]{1,20})?$';
  v_lat  double precision;
  v_lng  double precision;
  v_acc  double precision := 0;
begin
  if coalesce(p_payload->>'lat', '') !~ c_num or coalesce(p_payload->>'lng', '') !~ c_num then
    place := 'sin_ubicacion';
    return;
  end if;
  v_lat := (p_payload->>'lat')::double precision;
  v_lng := (p_payload->>'lng')::double precision;
  if abs(v_lat) > 90 or abs(v_lng) > 180 then
    place := 'sin_ubicacion';
    return;
  end if;
  select * into w from public.work_places where company_id = p_company;
  if w.company_id is null then
    place := 'sin_lugar';
    return;
  end if;
  if coalesce(p_payload->>'accuracy', '') ~ c_num then
    v_acc := greatest((p_payload->>'accuracy')::double precision, 0);
  end if;
  distance := round(2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(v_lat - w.lat) / 2), 2)
    + cos(radians(w.lat)) * cos(radians(v_lat)) * power(sin(radians(v_lng - w.lng) / 2), 2)))));
  place := case when distance <= w.radius + least(v_acc, 100) then 'dentro' else 'fuera' end;
end;
$$;

-- Pasa la jornada a lo que se debe pagar.
create or replace function app.settle_shift(e public.employees, p_shift uuid)
returns void language plpgsql set search_path = '' as $$
declare
  s       public.work_shifts%rowtype;
  v_total integer;
begin
  select * into s from public.work_shifts where id = p_shift;
  if e.pay_type = 'hora' then
    delete from public.employee_days where shift_id = s.id and payment_id is null;
    if not s.removed and s.minutes > 0 then
      insert into public.employee_days (company_id, employee_id, work_date, portion, amount, shift_id, minutes, auto)
      values (e.company_id, e.id, s.work_date, 1, round(e.amount * s.minutes / 60, 2), s.id, s.minutes, true);
    end if;
  elsif e.pay_type = 'dia' then
    select coalesce(sum(minutes), 0) into v_total from public.work_shifts
     where employee_id = e.id and work_date = s.work_date and not removed;
    if v_total >= e.day_hours * 60 - 15 then
      -- Lo que ya decidió una persona se respeta.
      insert into public.employee_days (company_id, employee_id, work_date, portion, amount, auto)
      values (e.company_id, e.id, s.work_date, 1, e.amount, true)
      on conflict (employee_id, work_date) where shift_id is null do nothing;
    else
      delete from public.employee_days where employee_id = e.id and work_date = s.work_date and auto and payment_id is null;
    end if;
  end if;
end;
$$;

-- El empleado vinculado a quien tiene la sesión.
create or replace function app.my_employee(p_company uuid)
returns public.employees language sql stable set search_path = '' as $$
  select e from public.employees e where e.company_id = p_company and e.user_id = (select auth.uid()) and not e.archived;
$$;

-- ---------------------------------------------------------------------
-- 4. El empleado: entrada, salida y comprobación
-- p_payload = {"kind": "entrada"|"salida"|"revision", "lat"?, "lng"?, "accuracy"?}
-- ---------------------------------------------------------------------
create or replace function public.register_attendance(p_company uuid, p_payload jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  e      public.employees%rowtype;
  s      public.work_shifts%rowtype;
  v_kind text := p_payload->>'kind';
  p      record;
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'marcar entrada');
  end if;
  e := app.my_employee(p_company);
  if e.id is null then
    perform app.fail('SIN_EMPLEADO');
  end if;
  if v_kind is null or v_kind not in ('entrada', 'salida', 'revision') then
    perform app.fail('JORNADA_INVALIDA', 'indique entrada o salida');
  end if;
  e := app.lock_employee(p_company, e.id);
  select * into p from app.check_place(p_company, p_payload);
  -- Una entrada de hace más de 16 horas es una salida olvidada: la revisa el encargado.
  update public.work_shifts set forgotten = true
   where employee_id = e.id and ended_at is null and not forgotten and not removed and started_at < now() - interval '16 hours';
  select * into s from public.work_shifts
   where employee_id = e.id and ended_at is null and not forgotten and not removed for update;

  if v_kind = 'entrada' then
    -- Doble toque o dos pestañas: la entrada es una.
    if s.id is null then
      insert into public.work_shifts (company_id, employee_id, work_date, started_at, start_place, start_distance)
      values (p_company, e.id, app.gt_today(), now(), p.place, p.distance);
    end if;
    return p.place;
  end if;
  if s.id is null then
    perform app.fail('SIN_ENTRADA');
  end if;
  if v_kind = 'salida' then
    update public.work_shifts
       set ended_at = greatest(now(), started_at + interval '1 second'), end_place = p.place, end_distance = p.distance,
           minutes = floor(extract(epoch from now() - started_at) / 60)
     where id = s.id;
    perform app.settle_shift(e, s.id);
  elsif not exists (select 1 from public.work_checks where shift_id = s.id and checked_at > now() - interval '10 minutes') then
    insert into public.work_checks (company_id, shift_id, place, distance) values (p_company, s.id, p.place, p.distance);
  end if;
  return p.place;
end;
$$;

-- Lo suyo: su jornada, sus días y sus pagos. Vacío si no está vinculado.
create or replace function public.my_attendance(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  e       public.employees%rowtype;
  v_desde date := app.gt_today() - 30;
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'marcar entrada');
  end if;
  e := app.my_employee(p_company);
  if e.id is null then
    return jsonb_build_object('empleado', null);
  end if;
  return jsonb_build_object(
    'empleado', jsonb_build_object('nombre', e.name, 'forma', e.pay_type, 'monto', e.amount, 'adelanto', app.advance_balance(e.id)),
    'entrada', (select s.started_at from public.work_shifts s
                 where s.employee_id = e.id and s.ended_at is null and not s.forgotten and not s.removed and s.started_at >= now() - interval '16 hours'),
    'dias', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.fecha, 'minutos', x.minutos, 'sin_salida', x.sin_salida,
                'parte', d.parte, 'monto', d.monto, 'pagado', coalesce(d.pagado, false)) order by x.fecha desc)
        from (select f.fecha, coalesce(sum(s.minutes), 0) as minutos,
                     coalesce(bool_or(s.ended_at is null and (s.forgotten or s.started_at < now() - interval '16 hours')), false) as sin_salida
                from (select work_date as fecha from public.work_shifts where employee_id = e.id and work_date >= v_desde and not removed
                      union select work_date from public.employee_days where employee_id = e.id and work_date >= v_desde) f
                left join public.work_shifts s on s.employee_id = e.id and s.work_date = f.fecha and not s.removed
               group by f.fecha) x
        left join lateral (select max(y.portion) as parte, sum(y.amount) as monto, bool_and(y.payment_id is not null) as pagado
                             from public.employee_days y where y.employee_id = e.id and y.work_date = x.fecha) d on true), '[]'::jsonb),
    'pagos', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'numero', p.number, 'clase', p.kind, 'total', p.total,
                'fecha', (p.created_at at time zone 'America/Guatemala')::date, 'recibido', p.received_at is not null) order by p.created_at desc)
        from (select * from public.payroll_payments where employee_id = e.id and status = 'confirmado' order by created_at desc limit 15) p), '[]'::jsonb));
end;
$$;

create or replace function public.confirm_payroll_receipt(p_company uuid, p_payment uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.employees%rowtype;
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'confirmar pago');
  end if;
  e := app.my_employee(p_company);
  update public.payroll_payments set received_at = coalesce(received_at, now())
   where id = p_payment and company_id = p_company and employee_id = e.id and status = 'confirmado';
  if not found then
    perform app.fail('SUELDO_INVALIDO', 'ese pago no existe');
  end if;
  perform app.audit(p_company, 'sueldo.recibido', 'payroll_payments', p_payment::text);
end;
$$;

-- ---------------------------------------------------------------------
-- 5. El encargado: ubicación del negocio y correcciones
-- p_payload = {"lat", "lng", "radius"}
-- ---------------------------------------------------------------------
create or replace function public.set_work_place(p_company uuid, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c_num constant text := '^-?[0-9]{1,3}(\.[0-9]{1,20})?$';
begin
  perform app.require_company_owner(p_company);
  if coalesce(p_payload->>'lat', '') !~ c_num or coalesce(p_payload->>'lng', '') !~ c_num
     or abs((p_payload->>'lat')::numeric) > 90 or abs((p_payload->>'lng')::numeric) > 180
     or coalesce(p_payload->>'radius', '') not in ('50', '100', '150', '300', '500') then
    perform app.fail('UBICACION_INVALIDA');
  end if;
  insert into public.work_places (company_id, lat, lng, radius)
  values (p_company, (p_payload->>'lat')::double precision, (p_payload->>'lng')::double precision, (p_payload->>'radius')::integer)
  on conflict (company_id) do update set lat = excluded.lat, lng = excluded.lng, radius = excluded.radius, updated_by = auth.uid(), updated_at = now();
  perform app.audit(p_company, 'negocio.ubicacion', 'work_places', p_company::text, null, jsonb_build_object('radio', p_payload->>'radius'));
end;
$$;

-- p_payload = {"shift_id"?, "employee_id"?, "date"?, "start": "08:00", "end": "17:00", "reason", "removed"?}
-- Sin shift_id agrega una jornada: a quien no tiene teléfono u olvidó marcar.
create or replace function public.fix_shift(p_company uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  c_hora   constant text := '^([01][0-9]|2[0-3]):[0-5][0-9]$';
  s        public.work_shifts%rowtype;
  e        public.employees%rowtype;
  v_reason text := btrim(coalesce(p_payload->>'reason', ''));
  v_quita  boolean := coalesce(p_payload->>'removed', '') = 'true';
  v_date   date;
  v_start  timestamptz;
  v_end    timestamptz;
  v_id     uuid;
begin
  perform app.require_attendance(p_company);
  if char_length(v_reason) not between 5 and 200 then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  if p_payload->>'shift_id' is not null then
    select * into s from public.work_shifts where id = app.try_uuid(p_payload->>'shift_id') and company_id = p_company and not removed;
    if s.id is null then
      perform app.fail('JORNADA_INVALIDA', 'ya no existe');
    end if;
  end if;
  e := app.lock_employee(p_company, coalesce(s.employee_id, app.try_uuid(p_payload->>'employee_id')));
  perform app.not_own_attendance(p_company, e.user_id);
  if e.archived then
    perform app.fail('EMPLEADO_INVALIDO');
  end if;
  if s.id is not null then
    select * into s from public.work_shifts where id = s.id for update;
  end if;
  v_date := coalesce(s.work_date, app.expense_date_of(p_payload->>'date', app.gt_today()));
  if v_date > app.gt_today() or v_date < app.gt_today() - 60 then
    perform app.fail('FECHA_INVALIDA', 'desde hace 60 días hasta hoy');
  end if;
  if exists (select 1 from public.employee_days d where d.employee_id = e.id and d.payment_id is not null
              and (d.shift_id = s.id or (d.shift_id is null and d.work_date = v_date))) then
    perform app.fail('DIA_YA_PAGADO', e.name);
  end if;

  if not v_quita then
    if coalesce(p_payload->>'start', '') !~ c_hora or coalesce(p_payload->>'end', '') !~ c_hora then
      perform app.fail('JORNADA_INVALIDA', 'ingrese la hora de entrada y de salida');
    end if;
    v_start := (v_date + (p_payload->>'start')::time) at time zone 'America/Guatemala';
    v_end := (v_date + (p_payload->>'end')::time) at time zone 'America/Guatemala';
    -- Turno de noche: sale al día siguiente.
    if v_end <= v_start then
      v_end := v_end + interval '1 day';
    end if;
    if v_end > now() or v_end - v_start > interval '16 hours' then
      perform app.fail('JORNADA_INVALIDA', 'la salida no puede ser futura ni pasar de 16 horas');
    end if;
    if exists (select 1 from public.work_shifts x where x.employee_id = e.id and x.id is distinct from s.id and not x.removed and not x.forgotten
                and x.started_at < v_end and coalesce(x.ended_at, now()) > v_start) then
      perform app.fail('JORNADA_INVALIDA', 'se cruza con otra del mismo empleado');
    end if;
  elsif s.id is null then
    perform app.fail('JORNADA_INVALIDA', 'ya no existe');
  end if;

  if s.id is null then
    insert into public.work_shifts (company_id, employee_id, work_date, started_at, ended_at, minutes, start_place, end_place, corrected_by, corrected_at, reason)
    values (p_company, e.id, v_date, v_start, v_end, floor(extract(epoch from v_end - v_start) / 60), 'a_mano', 'a_mano', auth.uid(), now(), v_reason)
    returning id into v_id;
  else
    v_id := s.id;
    update public.work_shifts
       set original = coalesce(original, jsonb_build_object('entrada', s.started_at, 'salida', s.ended_at)),
           started_at = coalesce(v_start, started_at), ended_at = coalesce(v_end, ended_at),
           minutes = case when v_quita then minutes else floor(extract(epoch from v_end - v_start) / 60) end,
           end_place = coalesce(end_place, case when not v_quita then 'a_mano' end),
           forgotten = false, removed = v_quita, corrected_by = auth.uid(), corrected_at = now(), reason = v_reason
     where id = v_id;
  end if;
  perform app.settle_shift(e, v_id);
  perform app.audit(p_company, case when v_quita then 'jornada.quitar' else 'jornada.corregir' end, 'work_shifts', v_id::text,
    case when s.id is null then null else jsonb_build_object('entrada', s.started_at, 'salida', s.ended_at) end,
    jsonb_build_object('entrada', v_start, 'salida', v_end), v_reason);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Lo que muestra la pantalla de Sueldos (la del 69, con jornadas)
-- ---------------------------------------------------------------------
create or replace function app.shifts_of_day(p_employee uuid, p_date date)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'entrada', s.started_at, 'salida', s.ended_at, 'minutos', s.minutes,
      'lugar_entrada', s.start_place, 'distancia_entrada', s.start_distance, 'lugar_salida', s.end_place, 'distancia_salida', s.end_distance,
      'sin_salida', s.ended_at is null and (s.forgotten or s.started_at < now() - interval '16 hours'), 'quitada', s.removed,
      'revisiones', (select count(*) from public.work_checks c where c.shift_id = s.id),
      'revisiones_fuera', (select count(*) from public.work_checks c where c.shift_id = s.id and c.place = 'fuera'),
      'corrigio', case when s.corrected_by is not null then coalesce((select nullif(u.full_name, '') from public.user_profiles u where u.id = s.corrected_by), 'Equipo') end,
      'motivo', s.reason, 'original', s.original) order by s.started_at), '[]'::jsonb)
    from public.work_shifts s where s.employee_id = p_employee and s.work_date = p_date;
$$;

-- Fechas donde alguien debe decidir: sin salida, o trabajó menos de su jornada.
create or replace function app.days_to_review(e public.employees)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('fecha', x.work_date, 'minutos', x.minutos, 'sin_salida', x.sin_salida) order by x.work_date), '[]'::jsonb)
    from (select s.work_date, coalesce(sum(s.minutes), 0) as minutos,
                 bool_or(s.ended_at is null and (s.forgotten or s.started_at < now() - interval '16 hours')) as sin_salida,
                 bool_or(s.ended_at is null and not s.forgotten and s.started_at >= now() - interval '16 hours') as trabajando
            from public.work_shifts s
           where s.employee_id = e.id and not s.removed and s.work_date >= app.gt_today() - 60
           group by s.work_date) x
   where x.sin_salida
      or (e.pay_type = 'dia' and not x.trabajando
          and not exists (select 1 from public.employee_days d where d.employee_id = e.id and d.work_date = x.work_date));
$$;

create or replace function public.payroll_board(p_company uuid, p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_paga boolean := app.has_permission(p_company, 'sueldo.pagar');
  v_mes  date := date_trunc('month', app.gt_today()::timestamp)::date;
begin
  perform app.require_attendance(p_company);
  return jsonb_build_object(
    'paga', v_paga,
    'lugar', (select w.radius from public.work_places w where w.company_id = p_company),
    'empleados', coalesce((select jsonb_agg(
        jsonb_build_object('id', e.id, 'nombre', e.name, 'puesto', e.position, 'forma', e.pay_type,
          'parte', d.parte, 'dia_pagado', coalesce(d.pagado, false), 'vinculado', e.user_id is not null, 'horas_dia', e.day_hours,
          'marco', d.marco, 'propio', coalesce(e.user_id = auth.uid(), false),
          'jornadas', app.shifts_of_day(e.id, p_date), 'por_revisar', app.days_to_review(e))
        -- Los montos solo salen de la base para quien paga.
        || case when not v_paga then '{}'::jsonb else jsonb_build_object(
          'monto', e.amount, 'inicio', e.starts_on, 'usuario_id', e.user_id, 'adelanto', app.advance_balance(e.id),
          'dias', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.work_date, 'parte', x.parte, 'monto', x.monto, 'minutos', x.minutos) order by x.work_date)
                              from (select y.work_date, max(y.portion) as parte, sum(y.amount) as monto, sum(y.minutes) as minutos
                                      from public.employee_days y where y.employee_id = e.id and y.payment_id is null and y.amount > 0
                                     group by y.work_date) x), '[]'::jsonb),
          'periodo', case when e.pay_type in ('hora', 'dia') then null else
            (select case when n.desde is not null then jsonb_build_object('desde', n.desde, 'hasta', n.hasta) end from app.next_pay_period(e.id) n) end) end
        order by e.name)
      from public.employees e
      left join lateral (select max(y.portion) as parte, bool_and(y.payment_id is not null) as pagado,
                                max(case when not y.auto then coalesce(nullif(u.full_name, ''), 'Equipo') end) as marco
                           from public.employee_days y left join public.user_profiles u on u.id = y.marked_by
                          where y.employee_id = e.id and y.work_date = p_date) d on true
     where e.company_id = p_company and not e.archived), '[]'::jsonb),
    -- Para vincular al empleado con su usuario.
    'usuarios', case when not v_paga then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'nombre', z.nombre) order by z.nombre)
      from (select distinct u.id, coalesce(nullif(u.full_name, ''), 'Sin nombre') as nombre
              from public.company_members m join public.user_profiles u on u.id = m.user_id
             where m.company_id = p_company and m.active and (m.valid_until is null or m.valid_until > now())) z), '[]'::jsonb) end,
    'pagado_mes', case when v_paga then (select coalesce(sum(p.total), 0) from public.payroll_payments p
       where p.company_id = p_company and p.status = 'confirmado' and (p.created_at at time zone 'America/Guatemala')::date >= v_mes) end,
    'cuentas', case when not v_paga then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', m.id, 'nombre', m.name, 'tipo', m.kind,
        'saldo', case when app.has_permission(p_company, 'config.editar') then app.money_available(p_company, m.id) end)) order by m.kind = 'banco', m.name)
      from public.money_accounts m
     where m.company_id = p_company and not m.archived and m.kind in ('efectivo', 'banco')), '[]'::jsonb) end);
end;
$$;

create or replace function public.employee_payments(p_company uuid, p_employee uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'sueldo.pagar');
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'numero', p.number, 'clase', p.kind, 'forma', p.pay_type, 'fecha', (p.created_at at time zone 'America/Guatemala')::date,
      'desde', p.period_from, 'hasta', p.period_to, 'dias', p.days, 'minutos', p.minutes, 'base', p.base, 'extra', p.extra, 'descuento', p.discount,
      'total', p.total, 'nota', p.note, 'cuenta', p.account, 'recibido', p.received_at is not null, 'anulado', p.status = 'anulado', 'motivo_anulacion', p.void_reason)
      order by p.created_at desc)
    from (select y.*, m.name as account from public.payroll_payments y
            left join public.expenses x on x.id = y.expense_id
            left join public.money_accounts m on m.id = x.money_account_id
           where y.company_id = p_company and y.employee_id = p_employee
           order by y.created_at desc limit 100) p), '[]'::jsonb);
end;
$$;

revoke all on function app.not_own_attendance(uuid, uuid) from public, anon, authenticated;
revoke all on function app.check_place(uuid, jsonb) from public, anon, authenticated;
revoke all on function app.settle_shift(public.employees, uuid) from public, anon, authenticated;
revoke all on function app.my_employee(uuid) from public, anon, authenticated;
revoke all on function app.shifts_of_day(uuid, date) from public, anon, authenticated;
revoke all on function app.days_to_review(public.employees) from public, anon, authenticated;
revoke execute on function public.register_attendance(uuid, jsonb) from public, anon;
grant execute on function public.register_attendance(uuid, jsonb) to authenticated;
revoke execute on function public.my_attendance(uuid) from public, anon;
grant execute on function public.my_attendance(uuid) to authenticated;
revoke execute on function public.confirm_payroll_receipt(uuid, uuid) from public, anon;
grant execute on function public.confirm_payroll_receipt(uuid, uuid) to authenticated;
revoke execute on function public.set_work_place(uuid, jsonb) from public, anon;
grant execute on function public.set_work_place(uuid, jsonb) to authenticated;
revoke execute on function public.fix_shift(uuid, jsonb) from public, anon;
grant execute on function public.fix_shift(uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
