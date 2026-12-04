-- =====================================================================
-- 04_terceros_precios.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Clientes, proveedores, listas de precios con vigencia y
--            escalas, promociones (5 tipos iniciales + liquidación),
--            cupones y uso de promociones.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §4.5, §4.9, §4.14, §4.15. El precio
--            de una venta se decide aquí y se GUARDA en la línea; cambiar
--            un precio mañana no cambia la venta de hoy.
--
-- DEPENDE DE: 01_base.sql, 02_catalogo.sql, 03_inventario.sql
-- USADO EN:   06_compras.sql, 07_ventas.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Clientes. NIT "CF" = consumidor final (cliente genérico por empresa).
-- ---------------------------------------------------------------------
create table public.customers (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references public.companies(id),
  nit             text not null default 'CF' check (nit ~ '^(CF|[0-9]{1,12}[0-9K])$'),
  name            text not null check (char_length(trim(name)) between 1 and 120),
  phone           text,
  address         text,
  segment         text,                       -- mayorista, tienda, clienta frecuente…
  birthday        date,                       -- promociones de cumpleaños (§4.14)
  price_list_id   uuid,                       -- FK abajo
  credit_limit    numeric(14,2) not null default 0 check (credit_limit >= 0),
  credit_days     smallint not null default 0 check (credit_days between 0 and 180),
  credit_blocked  boolean not null default false,
  archived        boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Un NIT real se registra una vez por empresa (D04). CF puede repetirse.
create unique index customers_nit_uidx on public.customers (company_id, nit) where nit <> 'CF';

create trigger customers_updated_at before update on public.customers
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------
-- Proveedores. Descuentos y condiciones del proveedor (§4.4).
-- ---------------------------------------------------------------------
create table public.suppliers (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  nit              text not null check (nit ~ '^(CF|[0-9]{1,12}[0-9K])$'),
  name             text not null check (char_length(trim(name)) between 1 and 120),
  phone            text,
  contact_name     text,
  credit_days      smallint not null default 0 check (credit_days between 0 and 180),
  -- Descuento pronto pago: {"dias":10,"pct":2}
  early_pay_terms  jsonb,
  accepts_returns  boolean not null default false,   -- canje por vencer (LQ07)
  archived         boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create unique index suppliers_nit_uidx on public.suppliers (company_id, nit) where nit <> 'CF';

create trigger suppliers_updated_at before update on public.suppliers
  for each row execute function app.set_updated_at();

-- Qué presentación compra la empresa a qué proveedor y a qué costo pactado.
create table public.supplier_products (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  supplier_id      uuid not null references public.suppliers(id),
  presentation_id  uuid not null references public.presentations(id),
  supplier_code    text,
  agreed_cost      numeric(14,4) check (agreed_cost >= 0),
  unique (supplier_id, presentation_id)
);

-- ---------------------------------------------------------------------
-- Listas de precios: "Público", "Mayorista", "Ruta"…
-- ---------------------------------------------------------------------
create table public.price_lists (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  name        text not null,
  is_default  boolean not null default false,
  archived    boolean not null default false,
  unique (company_id, name)
);

create unique index price_lists_default_uidx on public.price_lists (company_id) where is_default;

alter table public.customers
  add constraint customers_price_list_fk foreign key (price_list_id) references public.price_lists(id);

-- ---------------------------------------------------------------------
-- Precios por presentación (y variante si aplica), con vigencia y
-- escalas: min_qty = 1 precio normal; min_qty = 12 precio por docena.
-- Cambiar un precio = cerrar el vigente y crear otro (queda historia).
-- ---------------------------------------------------------------------
create table public.prices (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  price_list_id    uuid not null references public.price_lists(id),
  presentation_id  uuid not null references public.presentations(id),
  variant_id       uuid references public.product_variants(id),
  min_qty          numeric(14,3) not null default 1 check (min_qty > 0),
  price            numeric(14,2) not null check (price >= 0),   -- con IVA
  valid_from       timestamptz not null default now(),
  valid_to         timestamptz,
  -- Precio bajo costo aprobado (solo vía liquidación, §4.15).
  approval_id      uuid references public.approval_requests(id),
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  constraint prices_validity check (valid_to is null or valid_to > valid_from),
  variant_key uuid generated always as (coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid)) stored
);

create unique index prices_current_uidx
  on public.prices (price_list_id, presentation_id, variant_key, min_qty) where valid_to is null;

-- ---------------------------------------------------------------------
-- Promociones (§4.14). Tipos iniciales:
--   porcentaje      % de descuento (value = 10)
--   precio_especial precio fijo (value = 8.50)
--   nxm             lleva N paga M (buy_qty = 3, pay_qty = 2)
--   combo           conjunto a precio fijo (líneas en promotion_items)
--   monto_compra    % o monto al pasar un total (min_amount)
--   liquidacion     precio especial por vencimiento; lotes y cantidad
--                   limitados; requiere aprobación del Dueño (§4.15)
-- ---------------------------------------------------------------------
create table public.promotions (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies(id),
  name           text not null,
  kind           text not null check (kind in (
                   'porcentaje', 'precio_especial', 'nxm', 'combo', 'monto_compra', 'liquidacion')),
  status         text not null default 'borrador'
                 check (status in ('borrador', 'por_autorizar', 'activa', 'pausada', 'terminada', 'anulada')),
  value          numeric(14,2) check (value >= 0),
  buy_qty        smallint check (buy_qty > 0),
  pay_qty        smallint check (pay_qty >= 0),
  min_amount     numeric(14,2) check (min_amount >= 0),
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  -- Días de la semana (1 = lunes … 7 = domingo); null = todos.
  weekdays       smallint[],
  segment        text,                        -- solo clientas frecuentes, etc.
  max_uses       integer check (max_uses > 0),
  max_per_sale   numeric(14,3) check (max_per_sale > 0),
  -- ¿Se suma con otras promociones? Por defecto no (PR06).
  stackable      boolean not null default false,
  priority       smallint not null default 100,
  approval_id    uuid references public.approval_requests(id),
  created_by     uuid not null default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint promotions_dates check (ends_at > starts_at),
  constraint promotions_nxm check (kind <> 'nxm' or (buy_qty is not null and pay_qty is not null and pay_qty < buy_qty)),
  constraint promotions_pct check (kind not in ('porcentaje') or value between 0 and 100),
  constraint promotions_liquidation_approved check (
    kind <> 'liquidacion' or status in ('borrador', 'por_autorizar', 'anulada') or approval_id is not null)
);

create trigger promotions_updated_at before update on public.promotions
  for each row execute function app.set_updated_at();

-- A qué aplica: producto, variante, presentación, categoría o lote.
create table public.promotion_items (
  id               uuid primary key default gen_random_uuid(),
  promotion_id     uuid not null references public.promotions(id),
  product_id       uuid references public.products(id),
  variant_id       uuid references public.product_variants(id),
  presentation_id  uuid references public.presentations(id),
  category_id      uuid references public.categories(id),
  lot_id           uuid references public.lots(id),          -- liquidación
  quantity         numeric(14,3) check (quantity > 0),        -- combo: cuántos; liquidación: tope
  constraint promotion_items_target check (num_nonnulls(product_id, variant_id, presentation_id, category_id, lot_id) >= 1)
);

create index promotion_items_promo_idx on public.promotion_items (promotion_id);

create table public.coupons (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies(id),
  promotion_id  uuid not null references public.promotions(id),
  code          text not null check (code ~ '^[A-Z0-9-]{4,20}$'),
  customer_id   uuid references public.customers(id),
  max_uses      integer not null default 1 check (max_uses > 0),
  used_count    integer not null default 0 check (used_count >= 0),
  unique (company_id, code),
  constraint coupons_uses check (used_count <= max_uses)
);

-- Cada vez que una promoción se aplica en una venta (tope de usos, reportes).
create table public.promotion_usage (
  id            bigint generated always as identity primary key,
  company_id    uuid not null references public.companies(id),
  promotion_id  uuid not null references public.promotions(id),
  coupon_id     uuid references public.coupons(id),
  sale_id       uuid not null,               -- FK en 07_ventas
  customer_id   uuid references public.customers(id),
  quantity      numeric(14,3) not null default 0,
  discount      numeric(14,2) not null check (discount >= 0),
  created_at    timestamptz not null default now()
);

create index promotion_usage_promo_idx on public.promotion_usage (promotion_id);
