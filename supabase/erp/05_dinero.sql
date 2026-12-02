-- =====================================================================
-- 05_dinero.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Libro de dinero único de partida doble, plan de cuentas
--            mínimo, cuentas de dinero (caja, bancos), cajas
--            registradoras, turnos de caja y arqueos.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3.4, §4.6, §4.7. Todo quetzal que
--            se mueve queda en un asiento cuyo debe = haber. Así el
--            saldo de caja, bancos, clientes y proveedores siempre
--            cuadra y se puede reconstruir.
--
-- DEPENDE DE: 01_base.sql
-- USADO EN:   06_compras.sql, 07_ventas.sql, 08_operacion.sql, 09_motor.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Plan de cuentas mínimo por empresa (lo crea app.bootstrap_company).
-- system_key: las cuentas que el motor usa sin preguntar (caja, ventas,
-- inventario, cxc, cxp, iva_debito, costo_ventas, perdidas…).
-- ---------------------------------------------------------------------
create table public.ledger_accounts (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  code        text not null check (code ~ '^[0-9]{1,8}$'),
  name        text not null,
  kind        text not null check (kind in ('activo', 'pasivo', 'patrimonio', 'ingreso', 'costo', 'gasto')),
  system_key  text,
  parent_id   uuid references public.ledger_accounts(id),
  archived    boolean not null default false,
  unique (company_id, code),
  unique (company_id, system_key)
);

-- ---------------------------------------------------------------------
-- Cuentas de dinero visibles para la gente: cajón de la tienda, caja
-- chica, cuenta del banco, billetera de la ruta. Cada una apunta a su
-- cuenta del libro; el saldo sale del libro, no de una columna.
-- ---------------------------------------------------------------------
create table public.money_accounts (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies(id),
  name               text not null,
  kind               text not null check (kind in ('efectivo', 'banco', 'tarjeta', 'billetera')),
  bank_name          text,
  account_number_last4 text check (account_number_last4 ~ '^[0-9]{4}$'),
  ledger_account_id  uuid not null references public.ledger_accounts(id),
  archived           boolean not null default false,
  unique (company_id, name),
  unique (ledger_account_id)
);

-- ---------------------------------------------------------------------
-- Asientos. Solo agregar: se anula con un asiento inverso (reverses_id).
-- ---------------------------------------------------------------------
create table public.ledger_entries (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references public.companies(id),
  entry_date      date not null default app.gt_today(),
  description     text not null,
  document_type   text not null,
  document_id     uuid not null,
  reverses_id     uuid references public.ledger_entries(id),
  created_by      uuid default auth.uid(),
  created_at      timestamptz not null default now()
);

create index ledger_entries_document_idx on public.ledger_entries (document_type, document_id);
create index ledger_entries_date_idx on public.ledger_entries (company_id, entry_date);
-- Un asiento solo se revierte una vez.
create unique index ledger_entries_reverse_uidx on public.ledger_entries (reverses_id) where reverses_id is not null;

-- Partidas: cada una es debe O haber, nunca ambos.
-- Los terceros (cliente, proveedor, empresa hermana) permiten sacar el
-- estado de cuenta de cada uno directo del libro.
create table public.ledger_lines (
  id                bigint generated always as identity primary key,
  entry_id          uuid not null references public.ledger_entries(id),
  company_id        uuid not null references public.companies(id),
  account_id        uuid not null references public.ledger_accounts(id),
  debit             numeric(14,2) not null default 0 check (debit >= 0),
  credit            numeric(14,2) not null default 0 check (credit >= 0),
  customer_id       uuid,          -- FK abajo (04 ya existe)
  supplier_id       uuid,
  partner_company_id uuid references public.companies(id),
  money_account_id  uuid references public.money_accounts(id),
  memo              text,
  constraint ledger_lines_one_side check ((debit > 0) <> (credit > 0))
);

alter table public.ledger_lines
  add constraint ledger_lines_customer_fk foreign key (customer_id) references public.customers(id),
  add constraint ledger_lines_supplier_fk foreign key (supplier_id) references public.suppliers(id);

create index ledger_lines_entry_idx on public.ledger_lines (entry_id);
create index ledger_lines_account_idx on public.ledger_lines (company_id, account_id);
create index ledger_lines_customer_idx on public.ledger_lines (customer_id) where customer_id is not null;
create index ledger_lines_supplier_idx on public.ledger_lines (supplier_id) where supplier_id is not null;

-- El asiento cuadra (debe = haber) y no mezcla empresas. Se revisa al
-- final de la transacción (deferred), cuando ya están todas las partidas.
create or replace function app.check_entry_balanced()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_debit   numeric;
  v_credit  numeric;
  v_lines   integer;
  v_bad_co  integer;
begin
  select coalesce(sum(l.debit), 0), coalesce(sum(l.credit), 0), count(*),
         count(*) filter (where l.company_id <> e.company_id)
    into v_debit, v_credit, v_lines, v_bad_co
    from public.ledger_entries e
    left join public.ledger_lines l on l.entry_id = e.id
   where e.id = new.entry_id
   group by e.id;

  if v_lines < 2 or v_debit <> v_credit or v_debit = 0 then
    raise exception 'ASIENTO_DESCUADRADO: asiento % debe % haber % (% partidas)',
      new.entry_id, v_debit, v_credit, v_lines using errcode = 'P0001';
  end if;
  if v_bad_co > 0 then
    raise exception 'ASIENTO_MEZCLA_EMPRESAS: asiento %', new.entry_id using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create constraint trigger ledger_lines_balanced
  after insert on public.ledger_lines
  deferrable initially deferred
  for each row execute function app.check_entry_balanced();

-- ---------------------------------------------------------------------
-- Cajas registradoras (el cajón físico) y turnos.
-- Cada empresa tiene su propio cajón (decidido): una caja pertenece a
-- una sola empresa.
-- ---------------------------------------------------------------------
create table public.cash_registers (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id),
  name              text not null,
  money_account_id  uuid not null references public.money_accounts(id),
  location_id       uuid references public.locations(id),   -- de dónde sale la mercadería
  archived          boolean not null default false,
  unique (company_id, name)
);

create table public.cash_sessions (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id),
  register_id       uuid not null references public.cash_registers(id),
  status            text not null default 'abierta' check (status in ('abierta', 'cerrada', 'cuadrada')),
  opened_by         uuid not null default auth.uid(),
  opened_at         timestamptz not null default now(),
  opening_amount    numeric(14,2) not null check (opening_amount >= 0),
  closed_by         uuid,
  closed_at         timestamptz,
  expected_amount   numeric(14,2),     -- lo calcula el sistema al cerrar
  counted_amount    numeric(14,2),     -- lo que contó el cajero
  difference        numeric(14,2) generated always as (counted_amount - expected_amount) stored,
  difference_approval_id uuid references public.approval_requests(id),
  reviewed_by       uuid,              -- quien cuadra no es quien contó (A05)
  reviewed_at       timestamptz,
  business_day_id   uuid,              -- jornada de granos (FK en 08)
  constraint cash_sessions_closed check ((status = 'abierta') = (closed_at is null)),
  constraint cash_sessions_reviewer check (reviewed_by is null or reviewed_by <> opened_by)
);

-- Una sola sesión abierta por caja (A01).
create unique index cash_sessions_one_open_uidx on public.cash_sessions (register_id) where status = 'abierta';

-- Arqueo por denominación (A03): {"200":2,"100":5,"0.25":8}
create table public.cash_counts (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references public.cash_sessions(id),
  kind          text not null check (kind in ('apertura', 'parcial', 'cierre')),
  denominations jsonb not null,
  total         numeric(14,2) not null check (total >= 0),
  counted_by    uuid not null default auth.uid(),
  counted_at    timestamptz not null default now()
);

-- Entradas y salidas de efectivo que no son ventas (retiro a bóveda,
-- pago chico, cambio). Cada una genera su asiento.
create table public.cash_movements (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  session_id       uuid not null references public.cash_sessions(id),
  kind             text not null check (kind in ('entrada', 'salida', 'retiro_boveda')),
  amount           numeric(14,2) not null check (amount > 0),
  reason           text not null,
  counter_account_id uuid not null references public.ledger_accounts(id),
  ledger_entry_id  uuid references public.ledger_entries(id),
  idempotency_key  uuid,
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now()
);
