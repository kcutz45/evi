-- =====================================================================
-- 07_ventas.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Ventas con estados separados (documento, entrega, pago,
--            fiscal), líneas con todo lo del momento guardado (precio,
--            costo, factor, promoción), componentes de cajas surtidas,
--            ventas divididas (grupo), devoluciones y recetas.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §4.5, §4.13, §4.16, §4.17. Una
--            venta confirmada no se edita: se anula o se devuelve.
--
-- DEPENDE DE: 01 a 06.
-- USADO EN:   08_operacion.sql, 09_motor.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Grupo de venta dividida (§4.13): un carrito en la abarrotería que
-- produce dos ventas (abarrotería + granos) con dos NIT y dos FEL.
-- ---------------------------------------------------------------------
create table public.sale_groups (
  id                uuid primary key default gen_random_uuid(),
  origin_company_id uuid not null references public.companies(id),
  cash_session_id   uuid references public.cash_sessions(id),
  total             numeric(14,2) not null check (total >= 0),
  idempotency_key   uuid not null,
  request_hash      text not null,
  created_by        uuid not null default auth.uid(),
  created_at        timestamptz not null default now(),
  unique (origin_company_id, idempotency_key)
);

create table public.sales (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id),
  number            text,
  status            text not null default 'borrador'
                    check (status in ('borrador', 'por_autorizar', 'confirmada', 'anulada')),
  delivery_status   text not null default 'entregada'
                    check (delivery_status in ('pendiente', 'parcial', 'entregada')),
  payment_status    text not null default 'pendiente'
                    check (payment_status in ('pendiente', 'parcial', 'pagada')),
  fiscal_status     text not null default 'sin_factura'
                    check (fiscal_status in ('sin_factura', 'pendiente', 'certificada', 'anulada', 'error')),
  customer_id       uuid not null references public.customers(id),
  -- Copia del momento: si el cliente cambia de NIT mañana, la venta no cambia.
  customer_nit      text not null,
  customer_name     text not null,
  price_list_id     uuid references public.price_lists(id),
  cash_session_id   uuid references public.cash_sessions(id),
  location_id       uuid not null references public.locations(id),
  sale_group_id     uuid references public.sale_groups(id),
  business_day_id   uuid,                         -- jornada de granos (FK en 08)
  -- Venta dividida: quién cobró el dinero (la abarrotería por cuenta de granos).
  collected_by_company_id uuid references public.companies(id),
  is_credit         boolean not null default false,
  due_date          date,
  subtotal          numeric(14,2) not null default 0 check (subtotal >= 0),
  discount          numeric(14,2) not null default 0 check (discount >= 0),
  total             numeric(14,2) not null default 0 check (total >= 0),
  vat               numeric(14,2) not null default 0 check (vat >= 0),
  cost_total        numeric(14,2) not null default 0 check (cost_total >= 0),
  amount_paid       numeric(14,2) not null default 0 check (amount_paid >= 0),
  approval_id       uuid references public.approval_requests(id),
  ledger_entry_id   uuid references public.ledger_entries(id),
  business_date     date not null default app.gt_today(),
  idempotency_key   uuid,
  request_hash      text,
  created_by        uuid not null default auth.uid(),
  created_at        timestamptz not null default now(),
  confirmed_by      uuid,
  confirmed_at      timestamptz,
  voided_by         uuid,
  voided_at         timestamptz,
  void_reason       text,
  unique (company_id, number),
  constraint sales_number check ((status in ('confirmada', 'anulada')) = (number is not null)),
  constraint sales_voided check ((status = 'anulada') = (voided_at is not null and void_reason is not null)),
  constraint sales_paid check (amount_paid <= total),
  constraint sales_credit_due check (not is_credit or due_date is not null),
  -- CF no puede quedar debiendo: el crédito es para clientes con nombre (D01).
  constraint sales_credit_named check (not is_credit or customer_nit <> 'CF')
);

create index sales_company_date_idx on public.sales (company_id, business_date desc);
create index sales_customer_idx on public.sales (customer_id) where status = 'confirmada';
create index sales_group_idx on public.sales (sale_group_id) where sale_group_id is not null;

alter table public.payment_allocations
  add constraint payment_allocations_sale_fk foreign key (sale_id) references public.sales(id);
alter table public.promotion_usage
  add constraint promotion_usage_sale_fk foreign key (sale_id) references public.sales(id);

-- ---------------------------------------------------------------------
-- Líneas. Todo lo que define el precio y el costo se guarda aquí.
-- ---------------------------------------------------------------------
create table public.sale_lines (
  id                uuid primary key default gen_random_uuid(),
  sale_id           uuid not null references public.sales(id),
  line_no           smallint not null check (line_no > 0),
  presentation_id   uuid not null references public.presentations(id),
  variant_id        uuid references public.product_variants(id),   -- null en caja surtida (ver componentes)
  lot_id            uuid references public.lots(id),
  description       text not null,
  quantity          numeric(14,3) not null check (quantity > 0),     -- en presentaciones
  factor            numeric(14,3) not null check (factor > 0),
  base_qty          numeric(14,3) generated always as (quantity * factor) stored,
  list_price        numeric(14,2) not null check (list_price >= 0),   -- precio de lista por presentación
  unit_price        numeric(14,2) not null check (unit_price >= 0),   -- precio final por presentación
  discount          numeric(14,2) not null default 0 check (discount >= 0),
  line_total        numeric(14,2) not null check (line_total >= 0),
  unit_cost         numeric(14,4) not null default 0 check (unit_cost >= 0),   -- por unidad base, al confirmar
  promotion_id      uuid references public.promotions(id),
  scanned_code      text,                 -- qué código se leyó (BC07: manual o lector)
  entry_mode        text not null default 'manual' check (entry_mode in ('lector', 'manual', 'busqueda', 'balanza')),
  prescription_id   uuid,                 -- FK abajo
  unique (sale_id, line_no)
);

-- Componentes de una caja surtida (V01-V02): qué sabores salieron.
create table public.sale_line_components (
  id            uuid primary key default gen_random_uuid(),
  sale_line_id  uuid not null references public.sale_lines(id),
  variant_id    uuid not null references public.product_variants(id),
  lot_id        uuid references public.lots(id),
  base_qty      numeric(14,3) not null check (base_qty > 0),
  unit_cost     numeric(14,4) not null default 0 check (unit_cost >= 0)
);

-- ---------------------------------------------------------------------
-- Recetas (farmacia, FA04). Se guardan con la venta.
-- ---------------------------------------------------------------------
create table public.prescriptions (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  doctor_name      text not null,
  doctor_license   text not null,           -- número de colegiado
  patient_name     text,
  issued_on        date not null,
  photo_path       text,                    -- Storage
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now()
);

alter table public.sale_lines
  add constraint sale_lines_prescription_fk foreign key (prescription_id) references public.prescriptions(id);

-- ---------------------------------------------------------------------
-- Devoluciones de clientes (V08-V12). Es un documento propio que apunta
-- a la venta original; nunca se edita la venta.
-- ---------------------------------------------------------------------
create table public.sale_returns (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id),
  sale_id           uuid not null references public.sales(id),
  number            text,
  status            text not null default 'borrador'
                    check (status in ('borrador', 'por_autorizar', 'confirmada', 'anulada')),
  refund_method     text not null check (refund_method in ('efectivo', 'credito_cliente', 'cambio')),
  -- A dónde vuelve la mercadería: tienda, cuarentena (farmacia) o pérdidas.
  to_location_id    uuid not null references public.locations(id),
  total             numeric(14,2) not null default 0 check (total >= 0),
  reason            text not null,
  approval_id       uuid references public.approval_requests(id),
  cash_session_id   uuid references public.cash_sessions(id),
  ledger_entry_id   uuid references public.ledger_entries(id),
  fel_credit_note_id uuid,                  -- FK en 08
  idempotency_key   uuid,
  created_by        uuid not null default auth.uid(),
  created_at        timestamptz not null default now(),
  confirmed_at      timestamptz,
  unique (company_id, number)
);

create table public.sale_return_lines (
  id             uuid primary key default gen_random_uuid(),
  return_id      uuid not null references public.sale_returns(id),
  sale_line_id   uuid not null references public.sale_lines(id),
  quantity       numeric(14,3) not null check (quantity > 0),    -- en presentaciones de la línea original
  refund_amount  numeric(14,2) not null check (refund_amount >= 0)
);

create index sale_return_lines_sale_line_idx on public.sale_return_lines (sale_line_id);
