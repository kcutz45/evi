-- =====================================================================
-- 50_visitadores.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Varios visitadores (vendedores) por proveedor: nombre,
--            teléfono, qué línea atiende y qué días pasa.
--
-- POR QUÉ EXISTE: El dueño (26-dic-2026): una misma distribuidora manda
--            a distintas personas según la línea de productos, y
--            suppliers.contact_name solo guarda una.
--
-- REGLAS:
--   - suppliers.contact_name y phone siguen siendo el contacto principal;
--     aquí van los demás.
--   - visit_days: ISO 1 lunes … 7 domingo. Vacío = sin día fijo.
--   - La llave (supplier_id, company_id) impide apuntar al proveedor de
--     otra empresa.
--   - No se borran: se archivan.
--   - Datos maestros: la app escribe directo con proveedores.editar.
--
-- DEPENDE DE: 04 (suppliers), 12 (app.is_member, app.has_permission).
-- USADO EN:   src/services/erp/visitadorService.ts
-- Se puede correr más de una vez.
-- =====================================================================

create unique index if not exists suppliers_id_company_uidx on public.suppliers (id, company_id);

create table if not exists public.supplier_visitors (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id),
  supplier_id  uuid not null,
  name         text not null check (char_length(trim(name)) between 1 and 80),
  phone        text check (char_length(phone) <= 30),
  product_line text check (char_length(product_line) <= 80),
  visit_days   smallint[] not null default '{}'
               check (visit_days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  archived     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint supplier_visitors_supplier_fk
    foreign key (supplier_id, company_id) references public.suppliers (id, company_id)
);

create index if not exists supplier_visitors_supplier_idx
  on public.supplier_visitors (supplier_id, company_id) where not archived;
create index if not exists supplier_visitors_company_idx on public.supplier_visitors (company_id);

drop trigger if exists supplier_visitors_updated_at on public.supplier_visitors;
create trigger supplier_visitors_updated_at before update on public.supplier_visitors
  for each row execute function app.set_updated_at();

alter table public.supplier_visitors enable row level security;
drop policy if exists supplier_visitors_read on public.supplier_visitors;
drop policy if exists supplier_visitors_insert on public.supplier_visitors;
drop policy if exists supplier_visitors_update on public.supplier_visitors;
create policy supplier_visitors_read on public.supplier_visitors for select to authenticated
  using (app.is_member(company_id));
select app.write_policy('supplier_visitors', 'proveedores.editar');

-- Empresa y proveedor no se cambian después de crear.
revoke all on public.supplier_visitors from anon, authenticated;
grant select on public.supplier_visitors to authenticated;
grant insert (company_id, supplier_id, name, phone, product_line, visit_days) on public.supplier_visitors to authenticated;
grant update (name, phone, product_line, visit_days, archived) on public.supplier_visitors to authenticated;

notify pgrst, 'reload schema';
