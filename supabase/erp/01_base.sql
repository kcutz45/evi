-- =====================================================================
-- 01_base.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Piezas base que usan todos los módulos: empresas, usuarios
--            y roles por empresa, límites del Gerente, periodos,
--            numeración de documentos, bitácora, autorizaciones y
--            claves de intento (idempotencia).
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3. Todo dato de negocio lleva
--            company_id y toda acción se valida por permiso de la
--            empresa. Se diseña una vez y los módulos solo la usan.
--
-- DEPENDE DE: Supabase (esquema auth, auth.uid()).
-- USADO EN:   02_catalogo.sql en adelante.
-- =====================================================================

-- Esquema privado: funciones internas que la API de Supabase NO expone
-- (Supabase solo publica el esquema public). Los módulos llaman app.*
-- desde funciones RPC de public.
create schema if not exists app;
revoke all on schema app from public, anon;
grant usage on schema app to authenticated;

-- ---------------------------------------------------------------------
-- Utilidades de fecha y auditoría de filas
-- ---------------------------------------------------------------------

-- "Hoy" en Guatemala (UTC-6). Si usáramos UTC, una venta de las 7 p.m.
-- caería en el día siguiente.
create or replace function app.gt_today()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Guatemala')::date;
$$;

create or replace function app.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Empresas
-- ---------------------------------------------------------------------
create table public.companies (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique check (code ~ '^[A-Z0-9]{1,6}$'),   -- E1, GRANOS…
  name           text not null check (char_length(trim(name)) between 1 and 80),
  legal_name     text,
  nit            text not null check (char_length(trim(nit)) between 1 and 20),
  business_line  text not null
                 check (business_line in ('abarroteria', 'granos', 'calzado', 'farmacia', 'otro')),
  -- Régimen de IVA: se define más adelante (estudio §11).
  vat_regime     text check (vat_regime in ('general', 'pequeno_contribuyente')),
  -- Costo oficial (estudio §4.3): promedio en todas. Cambiarlo a mitad
  -- de año lo bloquea app.guard_cost_method.
  cost_method    text not null default 'promedio' check (cost_method in ('promedio', 'peps')),
  settings       jsonb not null default '{}'::jsonb,
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create trigger companies_updated_at before update on public.companies
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------
-- Perfil de cada usuario (extiende auth.users)
-- is_owner: el Dueño ve y administra todas las empresas.
-- ---------------------------------------------------------------------
create table public.user_profiles (
  id          uuid primary key references auth.users(id) on delete restrict,
  full_name   text not null default '',
  is_owner    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger user_profiles_updated_at before update on public.user_profiles
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------
-- Roles y permisos (catálogo fijo; lo llena 11_arranque.sql)
-- ---------------------------------------------------------------------
create table public.roles (
  code         text primary key,          -- dueno, gerente, vendedor…
  name         text not null,
  description  text not null default ''
);

create table public.permissions (
  code         text primary key,          -- venta.confirmar, caja.cerrar…
  description  text not null
);

create table public.role_permissions (
  role_code        text not null references public.roles(code),
  permission_code  text not null references public.permissions(code),
  primary key (role_code, permission_code)
);

-- Membresía: qué rol tiene cada usuario en cada empresa.
-- valid_until permite la delegación temporal (vacaciones, §3.1).
create table public.company_members (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id),
  user_id      uuid not null references auth.users(id),
  role_code    text not null references public.roles(code),
  active       boolean not null default true,
  valid_until  timestamptz,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (company_id, user_id, role_code)
);

create index company_members_user_idx on public.company_members (user_id) where active;

create trigger company_members_updated_at before update on public.company_members
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------
-- Límites por empresa y rol (panel del Dueño, estudio §3.1)
-- "Hasta dónde decide el rol sin preguntarle al Dueño".
-- ---------------------------------------------------------------------
create table public.role_limits (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id),
  role_code   text not null references public.roles(code),
  limit_key   text not null check (limit_key in (
                'descuento_pct', 'devolucion_monto', 'pago_proveedor_monto',
                'promocion_pct', 'merma_monto')),
  value       numeric(14,2) not null check (value >= 0),
  updated_by  uuid default auth.uid(),
  updated_at  timestamptz not null default now(),
  unique (company_id, role_code, limit_key)
);

-- ---------------------------------------------------------------------
-- Periodos: un mes cerrado no acepta documentos (estudio §3.4)
-- ---------------------------------------------------------------------
create table public.periods (
  company_id  uuid not null references public.companies(id),
  year        smallint not null check (year between 2020 and 2100),
  month       smallint not null check (month between 1 and 12),
  status      text not null default 'abierto' check (status in ('abierto', 'cerrado')),
  closed_by   uuid,
  closed_at   timestamptz,
  primary key (company_id, year, month),
  constraint periods_closed_consistency check ((status = 'cerrado') = (closed_at is not null))
);

-- ---------------------------------------------------------------------
-- Numeración por empresa y tipo de documento (estudio §3.2)
-- La fila se bloquea al confirmar; si la transacción falla, el número
-- no se usa.
-- ---------------------------------------------------------------------
create table public.document_sequences (
  company_id  uuid not null references public.companies(id),
  doc_type    text not null,              -- V (venta), C (compra), R (recepción)…
  next_value  bigint not null default 1 check (next_value > 0),
  primary key (company_id, doc_type)
);

-- ---------------------------------------------------------------------
-- Bitácora: solo agregar. La escriben únicamente funciones del
-- servidor; ningún rol de la app puede modificarla ni borrarla.
-- ---------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  company_id  uuid references public.companies(id),
  user_id     uuid default auth.uid(),
  action      text not null,              -- venta.confirmar, limite.cambiar…
  entity      text not null,              -- sales, role_limits…
  entity_id   text,
  before      jsonb,
  after       jsonb,
  reason      text,
  created_at  timestamptz not null default now()
);

create index audit_log_company_idx on public.audit_log (company_id, created_at desc);

-- ---------------------------------------------------------------------
-- Autorizaciones (estudio §3.6)
-- payload_hash: huella de lo aprobado. Si el documento cambia, la
-- aprobación deja de valer.
-- ---------------------------------------------------------------------
create table public.approval_requests (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies(id),
  kind           text not null check (kind in (
                   'descuento', 'anulacion', 'devolucion', 'intercompania', 'precio',
                   'bajo_costo', 'liquidacion', 'pago_proveedor', 'merma', 'credito',
                   'promocion', 'diferencia_caja', 'otro')),
  document_type  text not null,
  -- Para documentos que aún no existen (una venta en el carrito), es la
  -- clave de intento del navegador: así la aprobación sirve solo para
  -- ESE intento y no se puede reusar en otra venta.
  document_id    uuid not null,
  amount         numeric(14,2),
  percent        numeric(6,2),
  payload        jsonb not null default '{}'::jsonb,
  payload_hash   text not null,
  reason         text,
  status         text not null default 'pendiente'
                 check (status in ('pendiente', 'aprobada', 'rechazada', 'vencida')),
  requested_by   uuid not null default auth.uid(),
  requested_at   timestamptz not null default now(),
  decided_by     uuid,
  decided_at     timestamptz,
  decision_note  text,
  -- El Dueño puede aprobar lo que él mismo pidió; queda marcado.
  self_approved  boolean not null default false,
  constraint approval_decision_consistency
    check ((status = 'pendiente') = (decided_at is null)),
  constraint approval_not_self
    check (decided_by is null or decided_by <> requested_by or self_approved)
);

create index approval_requests_pending_idx on public.approval_requests (company_id, status)
  where status = 'pendiente';

-- ---------------------------------------------------------------------
-- Claves de intento (estudio §3.5). El navegador genera la clave al
-- abrir el formulario; un reintento con el mismo contenido devuelve el
-- documento ya creado; con contenido distinto, conflicto.
-- ---------------------------------------------------------------------
create table public.idempotency_keys (
  company_id     uuid not null references public.companies(id),
  key            uuid not null,
  request_hash   text not null,
  document_type  text not null,
  document_id    uuid,
  created_by     uuid default auth.uid(),
  created_at     timestamptz not null default now(),
  primary key (company_id, key)
);
