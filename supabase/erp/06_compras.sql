-- =====================================================================
-- 06_compras.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Compras de punta a punta: orden → recepción (lo que llegó)
--            → factura del proveedor (lo que se debe) → pago. Notas de
--            crédito y descuentos del proveedor. Pagos y abonos
--            compartidos con ventas (payments + payment_allocations).
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §4.4 y §4.8. Separar recepción y
--            factura evita los errores C01-C10: llegó menos de lo
--            pedido, factura con otro precio, factura duplicada…
--
-- DEPENDE DE: 01 a 05.
-- USADO EN:   07_ventas.sql (payments), 09_motor.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Orden de compra (opcional: la abarrotería a veces compra sin orden).
-- ---------------------------------------------------------------------
create table public.purchase_orders (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  supplier_id      uuid not null references public.suppliers(id),
  number           text,
  status           text not null default 'borrador'
                   check (status in ('borrador', 'confirmada', 'recibida_parcial', 'recibida', 'cerrada', 'anulada')),
  expected_date    date,
  notes            text,
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now(),
  confirmed_at     timestamptz,
  unique (company_id, number)
);

create table public.purchase_order_lines (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.purchase_orders(id),
  presentation_id  uuid not null references public.presentations(id),
  variant_id       uuid not null references public.product_variants(id),
  -- Caja surtida con combinación (C01): la plantilla usada.
  assortment_template_id uuid references public.assortment_templates(id),
  quantity         numeric(14,3) not null check (quantity > 0),    -- en presentaciones
  factor           numeric(14,3) not null check (factor > 0),      -- copiado de la presentación
  unit_cost        numeric(14,4) not null check (unit_cost >= 0),  -- por presentación, sin IVA
  qty_received     numeric(14,3) not null default 0 check (qty_received >= 0)
);

-- ---------------------------------------------------------------------
-- Recepción: lo que físicamente entró. Mueve inventario
-- Proveedores → ubicación interna. El costo puede ser provisional hasta
-- que llegue la factura (C05).
-- ---------------------------------------------------------------------
create table public.purchase_receipts (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  supplier_id      uuid not null references public.suppliers(id),
  order_id         uuid references public.purchase_orders(id),
  location_id      uuid not null references public.locations(id),
  number           text,
  status           text not null default 'borrador'
                   check (status in ('borrador', 'confirmada', 'anulada')),
  business_date    date not null default app.gt_today(),
  idempotency_key  uuid,
  request_hash     text,
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now(),
  confirmed_by     uuid,
  confirmed_at     timestamptz,
  voided_by        uuid,
  voided_at        timestamptz,
  void_reason      text,
  unique (company_id, number),
  constraint purchase_receipts_confirmed check ((status = 'borrador') = (number is null))
);

create table public.purchase_receipt_lines (
  id               uuid primary key default gen_random_uuid(),
  receipt_id       uuid not null references public.purchase_receipts(id),
  order_line_id    uuid references public.purchase_order_lines(id),
  presentation_id  uuid not null references public.presentations(id),
  variant_id       uuid not null references public.product_variants(id),
  lot_code         text,
  expiry_date      date,
  lot_id           uuid references public.lots(id),        -- se llena al confirmar
  quantity         numeric(14,3) not null check (quantity > 0),
  factor           numeric(14,3) not null check (factor > 0),
  base_qty         numeric(14,3) generated always as (quantity * factor) stored,
  unit_cost        numeric(14,4) not null check (unit_cost >= 0),   -- por presentación, sin IVA
  is_bonus         boolean not null default false                    -- bonificación: costo 0 (C07)
);

create index purchase_receipt_lines_receipt_idx on public.purchase_receipt_lines (receipt_id);

-- ---------------------------------------------------------------------
-- Factura del proveedor: lo que se le debe. Crea la cuenta por pagar.
-- La serie + número del proveedor no se repite (C08).
-- ---------------------------------------------------------------------
create table public.supplier_invoices (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  supplier_id      uuid not null references public.suppliers(id),
  fel_series       text not null,
  fel_number       text not null,
  fel_uuid         text,                       -- autorización SAT
  invoice_date     date not null,
  due_date         date not null,
  status           text not null default 'borrador'
                   check (status in ('borrador', 'por_autorizar', 'confirmada', 'anulada')),
  subtotal         numeric(14,2) not null default 0 check (subtotal >= 0),
  discount         numeric(14,2) not null default 0 check (discount >= 0),
  vat              numeric(14,2) not null default 0 check (vat >= 0),
  total            numeric(14,2) not null default 0 check (total >= 0),
  -- Estado de pago separado del estado del documento (§3.2).
  payment_status   text not null default 'pendiente' check (payment_status in ('pendiente', 'parcial', 'pagada')),
  amount_paid      numeric(14,2) not null default 0 check (amount_paid >= 0),
  approval_id      uuid references public.approval_requests(id),
  ledger_entry_id  uuid references public.ledger_entries(id),
  idempotency_key  uuid,
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now(),
  confirmed_at     timestamptz,
  voided_at        timestamptz,
  void_reason      text,
  constraint supplier_invoices_paid check (amount_paid <= total),
  constraint supplier_invoices_due check (due_date >= invoice_date)
);

create unique index supplier_invoices_number_uidx
  on public.supplier_invoices (company_id, supplier_id, upper(fel_series), fel_number)
  where status <> 'anulada';

-- Qué recepciones cubre la factura (una factura puede cubrir varias y
-- una recepción puede facturarse en partes).
create table public.supplier_invoice_receipts (
  invoice_id   uuid not null references public.supplier_invoices(id),
  receipt_id   uuid not null references public.purchase_receipts(id),
  primary key (invoice_id, receipt_id)
);

create table public.supplier_invoice_lines (
  id                 uuid primary key default gen_random_uuid(),
  invoice_id         uuid not null references public.supplier_invoices(id),
  receipt_line_id    uuid references public.purchase_receipt_lines(id),
  description        text not null,
  quantity           numeric(14,3) not null check (quantity > 0),
  unit_cost          numeric(14,4) not null check (unit_cost >= 0),
  discount           numeric(14,2) not null default 0 check (discount >= 0),
  line_total         numeric(14,2) not null check (line_total >= 0)
);

-- ---------------------------------------------------------------------
-- Notas de crédito / descuentos del proveedor (§4.4): devolución de
-- mercadería, descuento posterior, bonificación en dinero, canje.
-- ---------------------------------------------------------------------
create table public.supplier_credit_notes (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  supplier_id      uuid not null references public.suppliers(id),
  invoice_id       uuid references public.supplier_invoices(id),
  kind             text not null check (kind in ('devolucion', 'descuento', 'bonificacion', 'canje')),
  fel_series       text,
  fel_number       text,
  status           text not null default 'borrador' check (status in ('borrador', 'confirmada', 'anulada')),
  amount           numeric(14,2) not null check (amount > 0),
  amount_applied   numeric(14,2) not null default 0 check (amount_applied >= 0),
  -- Si es devolución de mercadería: el documento de inventario que la sacó.
  inventory_document_id uuid references public.inventory_documents(id),
  reason           text not null,
  ledger_entry_id  uuid references public.ledger_entries(id),
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now(),
  constraint supplier_credit_notes_applied check (amount_applied <= amount)
);

-- ---------------------------------------------------------------------
-- Pagos (recibidos de clientes o hechos a proveedores) y su reparto
-- entre documentos. Un pago puede cubrir varias facturas (D02) y una
-- factura puede pagarse en varios abonos.
-- ---------------------------------------------------------------------
create table public.payments (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id),
  direction         text not null check (direction in ('entrante', 'saliente')),
  customer_id       uuid references public.customers(id),
  supplier_id       uuid references public.suppliers(id),
  partner_company_id uuid references public.companies(id),     -- entre empresas
  money_account_id  uuid not null references public.money_accounts(id),
  cash_session_id   uuid references public.cash_sessions(id),
  method            text not null check (method in ('efectivo', 'transferencia', 'deposito', 'tarjeta', 'cheque')),
  reference         text,                    -- número de boleta o transferencia
  amount            numeric(14,2) not null check (amount > 0),
  amount_allocated  numeric(14,2) not null default 0 check (amount_allocated >= 0),
  payment_date      date not null default app.gt_today(),
  status            text not null default 'confirmado' check (status in ('confirmado', 'anulado')),
  approval_id       uuid references public.approval_requests(id),
  ledger_entry_id   uuid references public.ledger_entries(id),
  idempotency_key   uuid,
  created_by        uuid not null default auth.uid(),
  created_at        timestamptz not null default now(),
  voided_at         timestamptz,
  void_reason       text,
  constraint payments_party check (num_nonnulls(customer_id, supplier_id, partner_company_id) = 1),
  constraint payments_allocated check (amount_allocated <= amount)
);

-- Misma boleta de banco no se registra dos veces (B02).
create unique index payments_reference_uidx on public.payments (company_id, money_account_id, reference)
  where reference is not null and status = 'confirmado';

create table public.payment_allocations (
  id             uuid primary key default gen_random_uuid(),
  payment_id     uuid not null references public.payments(id),
  -- Un solo destino por fila.
  sale_id        uuid,                         -- FK en 07_ventas
  supplier_invoice_id uuid references public.supplier_invoices(id),
  amount         numeric(14,2) not null check (amount > 0),
  created_at     timestamptz not null default now(),
  constraint payment_allocations_target check (num_nonnulls(sale_id, supplier_invoice_id) = 1)
);

create index payment_allocations_payment_idx on public.payment_allocations (payment_id);
