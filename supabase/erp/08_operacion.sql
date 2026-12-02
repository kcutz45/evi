-- =====================================================================
-- 08_operacion.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Operación diaria que cruza módulos: jornadas de granos
--            (local o ruta) con su liquidación, regla de venta
--            dividida, movimientos entre empresas, gastos, documentos
--            FEL y farmacia (alertas de lote, destrucción).
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §4.10, §4.11, §4.12, §4.13, §4.16.
--
-- DEPENDE DE: 01 a 07.
-- USADO EN:   09_motor.sql, 10_seguridad.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Jornadas (granos, §4.13). El Dueño habilita un día: en el local
-- (lunes) o en ruta (camión). Al terminar se liquida: lo que salió,
-- lo que se vendió, lo que volvió y el dinero.
-- ---------------------------------------------------------------------
create table public.business_days (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  day_date         date not null,
  mode             text not null check (mode in ('local', 'ruta')),
  status           text not null default 'habilitada'
                   check (status in ('habilitada', 'en_curso', 'por_liquidar', 'liquidada', 'anulada')),
  responsible_id   uuid not null references auth.users(id),
  -- Ruta: el camión es una ubicación interna propia.
  vehicle_location_id uuid references public.locations(id),
  route_name       text,
  enabled_by       uuid not null default auth.uid(),
  enabled_at       timestamptz not null default now(),
  started_at       timestamptz,
  closed_at        timestamptz,
  constraint business_days_route check (mode <> 'ruta' or vehicle_location_id is not null)
);

create unique index business_days_one_active_uidx on public.business_days (company_id, day_date, mode)
  where status <> 'anulada';

alter table public.cash_sessions
  add constraint cash_sessions_business_day_fk foreign key (business_day_id) references public.business_days(id);
alter table public.sales
  add constraint sales_business_day_fk foreign key (business_day_id) references public.business_days(id);

create table public.day_settlements (
  id                uuid primary key default gen_random_uuid(),
  business_day_id   uuid not null unique references public.business_days(id),
  company_id        uuid not null references public.companies(id),
  -- Resumen congelado al liquidar (unidades base y quetzales).
  loaded_value      numeric(14,2) not null default 0,
  sold_value        numeric(14,2) not null default 0,
  returned_value    numeric(14,2) not null default 0,
  shrink_value      numeric(14,2) not null default 0,
  cash_expected     numeric(14,2) not null default 0,
  cash_counted      numeric(14,2) not null default 0,
  credit_sales      numeric(14,2) not null default 0,
  difference        numeric(14,2) generated always as (cash_counted - cash_expected) stored,
  detail            jsonb not null default '{}'::jsonb,
  approval_id       uuid references public.approval_requests(id),
  settled_by        uuid not null default auth.uid(),
  settled_at        timestamptz not null default now(),
  reviewed_by       uuid,
  constraint day_settlements_reviewer check (reviewed_by is null or reviewed_by <> settled_by)
);

-- ---------------------------------------------------------------------
-- Venta dividida (§4.13): qué empresa puede vender productos de cuál
-- desde su caja. Ej.: abarrotería (origen) vende granos (dueña) de
-- martes a sábado. La farmacia nunca participa (BC09).
-- ---------------------------------------------------------------------
create table public.split_sale_rules (
  id                 uuid primary key default gen_random_uuid(),
  origin_company_id  uuid not null references public.companies(id),
  owner_company_id   uuid not null references public.companies(id),
  weekdays           smallint[] not null,            -- 2..6 = martes a sábado
  -- De qué ubicación de la empresa dueña sale la mercadería.
  owner_location_id  uuid not null references public.locations(id),
  active             boolean not null default true,
  created_by         uuid default auth.uid(),
  created_at         timestamptz not null default now(),
  unique (origin_company_id, owner_company_id),
  constraint split_sale_rules_distinct check (origin_company_id <> owner_company_id)
);

-- ---------------------------------------------------------------------
-- Movimientos entre empresas (§4.11): préstamo de mercadería o dinero,
-- cobro por cuenta de otra (venta dividida), pago de gasto compartido.
-- Cada uno deja una deuda espejo: cuenta por cobrar en una y por pagar
-- en la otra, que deben sumar lo mismo (I03).
-- ---------------------------------------------------------------------
create table public.intercompany_transfers (
  id                 uuid primary key default gen_random_uuid(),
  from_company_id    uuid not null references public.companies(id),
  to_company_id      uuid not null references public.companies(id),
  kind               text not null check (kind in ('mercaderia', 'dinero', 'cobro_por_cuenta', 'gasto_compartido')),
  status             text not null default 'borrador'
                     check (status in ('borrador', 'por_autorizar', 'enviada', 'recibida', 'liquidada', 'anulada')),
  amount             numeric(14,2) not null check (amount > 0),
  -- Precio de transferencia: al costo por defecto (I02).
  pricing            text not null default 'costo' check (pricing in ('costo', 'acordado')),
  sale_group_id      uuid references public.sale_groups(id),
  from_entry_id      uuid references public.ledger_entries(id),
  to_entry_id        uuid references public.ledger_entries(id),
  approval_id        uuid references public.approval_requests(id),
  reason             text,
  idempotency_key    uuid,
  created_by         uuid not null default auth.uid(),
  created_at         timestamptz not null default now(),
  received_by        uuid,
  received_at        timestamptz,
  constraint intercompany_distinct check (from_company_id <> to_company_id),
  -- Quien envía no es quien recibe (I04).
  constraint intercompany_receiver check (received_by is null or received_by <> created_by)
);

create table public.intercompany_transfer_lines (
  id            uuid primary key default gen_random_uuid(),
  transfer_id   uuid not null references public.intercompany_transfers(id),
  from_variant_id uuid not null references public.product_variants(id),
  to_variant_id   uuid references public.product_variants(id),   -- equivalente en la otra empresa
  lot_id        uuid references public.lots(id),
  base_qty      numeric(14,3) not null check (base_qty > 0),
  unit_cost     numeric(14,4) not null check (unit_cost >= 0)
);

-- ---------------------------------------------------------------------
-- Gastos (§4.12): luz, alquiler, sueldos, combustible de la ruta.
-- Un gasto compartido se reparte entre empresas (expense_shares).
-- ---------------------------------------------------------------------
create table public.expense_categories (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies(id),
  name               text not null,
  ledger_account_id  uuid not null references public.ledger_accounts(id),
  archived           boolean not null default false,
  unique (company_id, name)
);

create table public.expenses (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies(id),
  category_id        uuid not null references public.expense_categories(id),
  supplier_id        uuid references public.suppliers(id),
  number             text,
  status             text not null default 'borrador'
                     check (status in ('borrador', 'por_autorizar', 'confirmado', 'anulado')),
  description        text not null,
  amount             numeric(14,2) not null check (amount > 0),
  fel_series         text,
  fel_number         text,
  expense_date       date not null default app.gt_today(),
  money_account_id   uuid references public.money_accounts(id),   -- null = queda por pagar
  cash_session_id    uuid references public.cash_sessions(id),
  business_day_id    uuid references public.business_days(id),
  receipt_path       text,
  approval_id        uuid references public.approval_requests(id),
  ledger_entry_id    uuid references public.ledger_entries(id),
  idempotency_key    uuid,
  created_by         uuid not null default auth.uid(),
  created_at         timestamptz not null default now(),
  unique (company_id, number)
);

create table public.expense_shares (
  expense_id    uuid not null references public.expenses(id),
  company_id    uuid not null references public.companies(id),
  amount        numeric(14,2) not null check (amount > 0),
  transfer_id   uuid references public.intercompany_transfers(id),
  primary key (expense_id, company_id)
);

-- ---------------------------------------------------------------------
-- FEL (§4.9). Etapa 1: serie y número anotados a mano + reporte de
-- cuadre; etapa 2: exportar; etapa 3: certificar directo con CARI.
-- Un documento por venta, nota de crédito o anulación.
-- ---------------------------------------------------------------------
create table public.fel_documents (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  kind             text not null check (kind in ('FACT', 'FCAM', 'FPEQ', 'NCRE', 'NDEB', 'ANULACION')),
  sale_id          uuid references public.sales(id),
  sale_return_id   uuid references public.sale_returns(id),
  original_fel_id  uuid references public.fel_documents(id),   -- NCRE y anulación
  mode             text not null default 'manual' check (mode in ('manual', 'exportado', 'certificador')),
  status           text not null default 'pendiente'
                   check (status in ('pendiente', 'enviado', 'certificado', 'rechazado', 'anulado')),
  series           text,
  number           text,
  authorization_uuid text,
  receiver_nit     text not null,
  receiver_name    text not null,
  total            numeric(14,2) not null check (total >= 0),
  vat              numeric(14,2) not null default 0 check (vat >= 0),
  certified_at     timestamptz,
  request_payload  jsonb,
  response_payload jsonb,
  error_message    text,
  attempts         smallint not null default 0,
  cost             numeric(8,2) not null default 0,             -- Q0.50 por certificación
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now(),
  constraint fel_documents_source check (num_nonnulls(sale_id, sale_return_id, original_fel_id) >= 1),
  constraint fel_documents_certified check (status <> 'certificado' or (series is not null and number is not null))
);

-- Serie y número no se repiten por empresa (F03).
create unique index fel_documents_number_uidx on public.fel_documents (company_id, series, number)
  where number is not null;
-- Una venta tiene una sola factura vigente (F01).
create unique index fel_documents_sale_uidx on public.fel_documents (sale_id)
  where sale_id is not null and kind in ('FACT', 'FCAM', 'FPEQ') and status <> 'anulado';

alter table public.sale_returns
  add constraint sale_returns_fel_fk foreign key (fel_credit_note_id) references public.fel_documents(id);

-- ---------------------------------------------------------------------
-- Farmacia: alertas sanitarias y actas de destrucción (§4.16).
-- ---------------------------------------------------------------------
create table public.lot_alerts (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies(id),
  lot_id        uuid not null references public.lots(id),
  source        text not null,               -- MSPAS, laboratorio, droguería
  reference     text,
  description   text not null,
  created_by    uuid not null default auth.uid(),
  created_at    timestamptz not null default now()
);

create table public.destruction_records (
  id                     uuid primary key default gen_random_uuid(),
  company_id             uuid not null references public.companies(id),
  inventory_document_id  uuid not null references public.inventory_documents(id),
  act_number             text not null,
  witnesses              text,
  act_path               text,
  created_by             uuid not null default auth.uid(),
  created_at             timestamptz not null default now(),
  unique (company_id, act_number)
);
