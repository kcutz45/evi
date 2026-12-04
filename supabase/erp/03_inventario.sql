-- =====================================================================
-- 03_inventario.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Kardex. Ubicaciones (reales y virtuales), lotes con
--            vencimiento, existencias por ubicación, movimientos de solo
--            agregar, capas de costo, cajas abiertas, ajustes y conteos.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3.3 y §4.3. Toda existencia se
--            explica con movimientos "de una ubicación a otra". Nunca se
--            edita un número de existencia a mano.
--
-- DEPENDE DE: 01_base.sql, 02_catalogo.sql
-- USADO EN:   06_compras.sql, 07_ventas.sql, 08_operacion.sql, 09_motor.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- Ubicaciones. Las virtuales (Proveedores, Clientes, Pérdidas, Ajuste,
-- Tránsito) existen para que cada movimiento tenga origen y destino.
-- Solo las de tipo 'interna' guardan existencia que se puede vender.
-- ---------------------------------------------------------------------
create table public.locations (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  code        text not null check (code ~ '^[A-Z0-9_-]{1,20}$'),
  name        text not null,
  kind        text not null check (kind in (
                'interna',        -- tienda, bodega, refrigerador, camión
                'cuarentena',     -- farmacia: devoluciones, alertas (§4.16)
                'proveedor', 'cliente', 'perdida', 'ajuste',
                'transito',       -- entre empresas, ruta de granos
                'produccion')),   -- armado de cajas
  -- Una sola ubicación virtual de cada tipo por empresa (system_key).
  system_key  text,
  is_sellable boolean not null default false,
  is_cold     boolean not null default false,
  archived    boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (company_id, code),
  unique (company_id, system_key),
  constraint locations_sellable_internal check (not is_sellable or kind = 'interna')
);

-- ---------------------------------------------------------------------
-- Lotes. Obligatorios para productos con vencimiento (LQ06, FA01).
-- blocked: alerta sanitaria o lote vencido (no se vende).
-- ---------------------------------------------------------------------
create table public.lots (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies(id),
  variant_id         uuid not null references public.product_variants(id),
  code               text not null,
  expiry_date        date,
  sanitary_registry  text,
  blocked            boolean not null default false,
  blocked_reason     text,
  created_at         timestamptz not null default now(),
  unique (variant_id, code),
  constraint lots_block_reason check (not blocked or blocked_reason is not null)
);

create index lots_expiry_idx on public.lots (company_id, expiry_date) where not blocked;

-- ---------------------------------------------------------------------
-- Existencia actual por empresa, variante, ubicación y lote, siempre en
-- unidad base. Es una "foto" que solo escribe app.post_stock_move.
-- lot_key: el lote o un uuid cero, para que el unique funcione con nulos.
-- ---------------------------------------------------------------------
create table public.stock_levels (
  company_id   uuid not null references public.companies(id),
  variant_id   uuid not null references public.product_variants(id),
  location_id  uuid not null references public.locations(id),
  lot_id       uuid references public.lots(id),
  lot_key      uuid generated always as (coalesce(lot_id, '00000000-0000-0000-0000-000000000000'::uuid)) stored,
  quantity     numeric(14,3) not null default 0,
  updated_at   timestamptz not null default now(),
  primary key (company_id, variant_id, location_id, lot_key)
);

-- La regla dura: en ubicaciones internas no hay existencia negativa (K01).
-- Las virtuales sí bajan de cero (Proveedores queda en −entradas).
create or replace function app.check_stock_non_negative()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_kind text;
begin
  if new.quantity >= 0 then
    return null;
  end if;
  select kind into v_kind from public.locations where id = new.location_id;
  if v_kind in ('interna', 'cuarentena') then
    raise exception 'EXISTENCIA_INSUFICIENTE: variante % en ubicación % quedaría en %',
      new.variant_id, new.location_id, new.quantity
      using errcode = 'P0001';
  end if;
  return null;
end;
$$;

-- AFTER y no BEFORE: en un upsert (insert … on conflict do update) el
-- BEFORE INSERT ve la fila propuesta (−2) antes de sumarla a la existente;
-- el AFTER ve el saldo final.
create trigger stock_levels_non_negative after insert or update on public.stock_levels
  for each row execute function app.check_stock_non_negative();

-- ---------------------------------------------------------------------
-- Movimientos (Kardex). Solo agregar: una corrección es otro movimiento.
-- quantity siempre > 0; la dirección la dan origen y destino.
-- unit_cost: costo por unidad base al momento del movimiento.
-- ---------------------------------------------------------------------
create table public.stock_moves (
  id                bigint generated always as identity primary key,
  company_id        uuid not null references public.companies(id),
  variant_id        uuid not null references public.product_variants(id),
  lot_id            uuid references public.lots(id),
  from_location_id  uuid not null references public.locations(id),
  to_location_id    uuid not null references public.locations(id),
  quantity          numeric(14,3) not null check (quantity > 0),
  unit_cost         numeric(14,4) not null default 0 check (unit_cost >= 0),
  -- Qué documento lo originó (venta, recepción, ajuste…).
  document_type     text not null,
  document_id       uuid not null,
  document_line_id  uuid,
  moved_at          timestamptz not null default now(),
  business_date     date not null default app.gt_today(),
  created_by        uuid default auth.uid(),
  note              text,
  constraint stock_moves_distinct_locations check (from_location_id <> to_location_id)
);

create index stock_moves_variant_idx on public.stock_moves (company_id, variant_id, moved_at);
create index stock_moves_document_idx on public.stock_moves (document_type, document_id);

-- ---------------------------------------------------------------------
-- Costos
-- variant_costs: costo promedio ponderado vigente (costo oficial) y
--                último costo (para fijar precios), por variante.
-- cost_layers:   capas PEPS; cada entrada abre una, cada salida consume
--                de la más vieja. Sirve para PEPS y para el reporte de
--                rotación física.
-- ---------------------------------------------------------------------
create table public.variant_costs (
  company_id    uuid not null references public.companies(id),
  variant_id    uuid not null references public.product_variants(id),
  avg_cost      numeric(14,4) not null default 0 check (avg_cost >= 0),
  last_cost     numeric(14,4) not null default 0 check (last_cost >= 0),
  qty_on_hand   numeric(14,3) not null default 0,   -- en ubicaciones internas, para el promedio
  updated_at    timestamptz not null default now(),
  primary key (company_id, variant_id)
);

create table public.cost_layers (
  id              bigint generated always as identity primary key,
  company_id      uuid not null references public.companies(id),
  variant_id      uuid not null references public.product_variants(id),
  lot_id          uuid references public.lots(id),
  source_move_id  bigint not null references public.stock_moves(id),
  qty_in          numeric(14,3) not null check (qty_in > 0),
  qty_remaining   numeric(14,3) not null check (qty_remaining >= 0),
  unit_cost       numeric(14,4) not null check (unit_cost >= 0),
  created_at      timestamptz not null default now(),
  constraint cost_layers_remaining check (qty_remaining <= qty_in)
);

create index cost_layers_open_idx on public.cost_layers (company_id, variant_id, id)
  where qty_remaining > 0;

-- ---------------------------------------------------------------------
-- Cajas abiertas (farmacia y abarrotería, FA13-FA21). Registra que una
-- presentación cerrada se abrió y cuántas unidades base quedan sueltas.
-- La existencia total sigue en stock_levels; esto es el desglose.
-- ---------------------------------------------------------------------
create table public.open_packages (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  variant_id       uuid not null references public.product_variants(id),
  presentation_id  uuid not null references public.presentations(id),
  location_id      uuid not null references public.locations(id),
  lot_id           uuid references public.lots(id),
  qty_remaining    numeric(14,3) not null check (qty_remaining >= 0),
  opened_at        timestamptz not null default now(),
  opened_by        uuid default auth.uid(),
  closed_at        timestamptz,
  constraint open_packages_closed check ((qty_remaining = 0) = (closed_at is not null))
);

create index open_packages_active_idx on public.open_packages (company_id, variant_id, location_id)
  where closed_at is null;

-- ---------------------------------------------------------------------
-- Documentos de inventario: inventario inicial, ajuste, merma,
-- traslado interno, armado de cajas, destrucción, cuarentena.
-- Estados del documento: borrador → por_autorizar → confirmado → anulado.
-- ---------------------------------------------------------------------
create table public.inventory_documents (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  kind             text not null check (kind in (
                     'inicial', 'ajuste', 'merma', 'traslado', 'armado',
                     'desarmado', 'destruccion', 'cuarentena')),
  number           text,                -- se asigna al confirmar
  status           text not null default 'borrador'
                   check (status in ('borrador', 'por_autorizar', 'confirmado', 'anulado')),
  from_location_id uuid references public.locations(id),
  to_location_id   uuid references public.locations(id),
  reason           text,
  approval_id      uuid references public.approval_requests(id),
  business_date    date not null default app.gt_today(),
  idempotency_key  uuid,
  created_by       uuid not null default auth.uid(),
  created_at       timestamptz not null default now(),
  confirmed_by     uuid,
  confirmed_at     timestamptz,
  voided_by        uuid,
  voided_at        timestamptz,
  void_reason      text,
  unique (company_id, kind, number),
  constraint inventory_documents_confirmed check (
    (status in ('confirmado', 'anulado')) = (number is not null and confirmed_at is not null)),
  constraint inventory_documents_voided check (
    (status = 'anulado') = (voided_at is not null and void_reason is not null))
);

create table public.inventory_document_lines (
  id           uuid primary key default gen_random_uuid(),
  document_id  uuid not null references public.inventory_documents(id),
  variant_id   uuid not null references public.product_variants(id),
  lot_id       uuid references public.lots(id),
  quantity     numeric(14,3) not null check (quantity > 0),     -- unidad base
  unit_cost    numeric(14,4) check (unit_cost >= 0),           -- solo inventario inicial
  note         text
);

create index inventory_document_lines_doc_idx on public.inventory_document_lines (document_id);

-- ---------------------------------------------------------------------
-- Conteos físicos (K05-K07, FA19). La existencia del sistema se congela
-- al abrir el conteo; al confirmar, la diferencia genera un ajuste.
-- ---------------------------------------------------------------------
create table public.stock_counts (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies(id),
  location_id      uuid not null references public.locations(id),
  status           text not null default 'abierto'
                   check (status in ('abierto', 'contado', 'confirmado', 'anulado')),
  blind            boolean not null default true,   -- quien cuenta no ve el sistema
  adjustment_id    uuid references public.inventory_documents(id),
  opened_by        uuid not null default auth.uid(),
  opened_at        timestamptz not null default now(),
  confirmed_by     uuid,
  confirmed_at     timestamptz
);

create table public.stock_count_lines (
  id            uuid primary key default gen_random_uuid(),
  count_id      uuid not null references public.stock_counts(id),
  variant_id    uuid not null references public.product_variants(id),
  lot_id        uuid references public.lots(id),
  system_qty    numeric(14,3) not null,
  counted_qty   numeric(14,3) check (counted_qty >= 0),
  -- Desglose para fraccionados: {"Caja":2,"Blíster":3,"Tableta":5}
  breakdown     jsonb,
  counted_by    uuid,
  counted_at    timestamptz,
  unique (count_id, variant_id, lot_id)
);
