-- =====================================================================
-- 02_catalogo.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Catálogo de productos para los cuatro rubros: por
--            presentación (abarrotería), por peso (granos), por talla y
--            color (calzado) y medicamento (farmacia). Presentaciones
--            versionadas, códigos de barras, cajas surtidas.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §4.2, §4.16, §4.17. El tipo de
--            producto decide qué pide la pantalla; el modelo por dentro
--            es el mismo.
--
-- DEPENDE DE: 01_base.sql
-- USADO EN:   03_inventario.sql, 04_terceros_precios.sql, 07_ventas.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Unidades (catálogo global). La existencia SIEMPRE se lleva en la
-- unidad base del producto (la mínima que se vende).
-- ---------------------------------------------------------------------
create table public.units (
  code      text primary key,             -- unidad, libra, mililitro, par, tableta…
  name      text not null,
  kind      text not null check (kind in ('conteo', 'peso', 'volumen')),
  -- Decimales permitidos: 0 para unidades y pares, 3 para libras y ml.
  decimals  smallint not null default 0 check (decimals between 0 and 3)
);

-- ---------------------------------------------------------------------
-- Categorías (por empresa). Guardan el margen objetivo para el precio
-- sugerido (§4.14) y los días de aviso de vencimiento (§4.15).
-- ---------------------------------------------------------------------
create table public.categories (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies(id),
  parent_id          uuid references public.categories(id),
  name               text not null check (char_length(trim(name)) between 1 and 60),
  margin_target_pct  numeric(6,2) check (margin_target_pct >= 0),
  expiry_alert_days  smallint check (expiry_alert_days >= 0),
  archived           boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (company_id, parent_id, name)
);

create trigger categories_updated_at before update on public.categories
  for each row execute function app.set_updated_at();

-- Principios activos (farmacia): buscar equivalentes genérico ↔ marca.
create table public.active_ingredients (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  name        text not null check (char_length(trim(name)) between 1 and 120),
  unique (company_id, name)
);

-- ---------------------------------------------------------------------
-- Productos
-- kind:
--   presentacion  abarrotes (Frutal, Jumbo)
--   peso          granos a granel (base: libra)
--   talla_color   calzado (variantes = talla × color)
--   medicamento   farmacia (lote y vencimiento obligatorios)
--   armado        caja surtida armada en bodega (§4.3): producto propio
--   servicio      sin existencia (ej. envío)
-- ---------------------------------------------------------------------
create table public.products (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id),
  category_id         uuid references public.categories(id),
  kind                text not null
                      check (kind in ('presentacion', 'peso', 'talla_color', 'medicamento', 'armado', 'servicio')),
  name                text not null check (char_length(trim(name)) between 1 and 120),
  brand               text,
  base_unit           text not null references public.units(code),
  controls_expiry     boolean not null default false,
  -- Farmacia
  active_ingredient_id  uuid references public.active_ingredients(id),
  concentration       text,               -- 500 mg, 120 ml…
  pharmaceutical_form text,               -- tableta, jarabe, crema…
  laboratory          text,
  sanitary_registry   text,
  -- La farmacia NO vende controlados (decidido): la condición no existe.
  sale_condition      text not null default 'libre' check (sale_condition in ('libre', 'receta')),
  fractionable        boolean not null default false,
  requires_cold       boolean not null default false,
  -- Plantilla de la caja armada (solo kind = 'armado'); FK en 03_inventario.
  assortment_template_id uuid,
  archived            boolean not null default false,
  metadata            jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- Un medicamento siempre controla vencimiento (FA01, LQ06).
  constraint products_medicine_expiry check (kind <> 'medicamento' or controls_expiry),
  constraint products_assembled_template check ((kind = 'armado') = (assortment_template_id is not null))
);

create index products_company_idx on public.products (company_id) where not archived;
create index products_name_idx on public.products (company_id, lower(name));

create trigger products_updated_at before update on public.products
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------
-- Variantes: cada una es un SKU con su propia existencia.
-- attributes: {"sabor":"manzana"} · {"talla":"38","color":"negro"} ·
--             {"calidad":"negro"} (frijol)
-- Un producto sin variantes tiene una sola variante "única".
-- ---------------------------------------------------------------------
create table public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  product_id  uuid not null references public.products(id),
  sku         text not null check (char_length(trim(sku)) between 1 and 40),
  name        text not null,
  attributes  jsonb not null default '{}'::jsonb,
  min_stock   numeric(14,3) not null default 0 check (min_stock >= 0),
  archived    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (company_id, sku)
);

create index product_variants_product_idx on public.product_variants (product_id);

create trigger product_variants_updated_at before update on public.product_variants
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------
-- Presentaciones de venta y compra, con su equivalencia a la unidad base.
-- Versionadas (P01): cambiar el fardo de 6 a 8 cierra la versión vieja
-- (valid_to) y crea otra. Las líneas de venta guardan el factor que usaron.
-- ---------------------------------------------------------------------
create table public.presentations (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id),
  product_id   uuid not null references public.products(id),
  name         text not null check (char_length(trim(name)) between 1 and 40),  -- Caja 24, Blíster, Quintal…
  factor       numeric(14,3) not null check (factor > 0),                         -- unidades base que contiene
  is_assorted  boolean not null default false,  -- caja surtida que se arma al vender (kit)
  sellable     boolean not null default true,
  purchasable  boolean not null default true,
  -- Farmacia: una "caja" solo se vende cerrada (FA15) salvo que se permita.
  sell_only_sealed boolean not null default false,
  valid_from   timestamptz not null default now(),
  valid_to     timestamptz,
  replaces_id  uuid references public.presentations(id),
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  constraint presentations_validity check (valid_to is null or valid_to > valid_from)
);

-- Solo una versión vigente por nombre y producto (X09).
create unique index presentations_current_uidx
  on public.presentations (product_id, lower(name)) where valid_to is null;

-- ---------------------------------------------------------------------
-- Códigos de barras: uno por presentación (+ variante cuando aplica).
-- Se guardan normalizados (UPC-A de 12 dígitos → EAN-13 con 0, BC06).
-- is_internal: código generado por EVI para etiquetas (Code 128).
-- ---------------------------------------------------------------------
create or replace function app.normalize_barcode(p_code text)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_code ~ '^[0-9]{12}$' then '0' || p_code
    else upper(trim(p_code))
  end;
$$;

create table public.barcodes (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  code             text not null check (char_length(code) between 4 and 64),
  presentation_id  uuid not null references public.presentations(id),
  variant_id       uuid references public.product_variants(id),
  is_internal      boolean not null default false,
  valid_from       timestamptz not null default now(),
  valid_to         timestamptz,
  created_at       timestamptz not null default now(),
  constraint barcodes_normalized check (code = app.normalize_barcode(code))
);

-- Un código vigente apunta a una sola cosa por empresa (P03, BC05).
create unique index barcodes_current_uidx on public.barcodes (company_id, code) where valid_to is null;

-- Etiquetas impresas (calzado, granos a granel, fraccionados).
create table public.labels (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  barcode_id  uuid not null references public.barcodes(id),
  quantity    integer not null check (quantity > 0),
  printed_by  uuid default auth.uid(),
  printed_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Combinaciones de caja surtida (habituales y las de cajas armadas).
-- capacity: 24 en Frutal, 15 en Colombina (V01-V02, C01-C03).
-- ---------------------------------------------------------------------
create table public.assortment_templates (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  product_id       uuid not null references public.products(id),       -- Frutal
  name             text not null,                                       -- "Habitual 01", "Armada A"
  capacity         numeric(14,3) not null check (capacity > 0),
  archived         boolean not null default false,
  created_at       timestamptz not null default now(),
  unique (product_id, name)
);

create table public.assortment_template_lines (
  template_id  uuid not null references public.assortment_templates(id),
  variant_id   uuid not null references public.product_variants(id),
  quantity     numeric(14,3) not null check (quantity > 0),
  primary key (template_id, variant_id)
);

alter table public.products
  add constraint products_assortment_template_fk
  foreign key (assortment_template_id) references public.assortment_templates(id);
