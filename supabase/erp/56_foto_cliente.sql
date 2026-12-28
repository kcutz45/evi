-- =====================================================================
-- 56_foto_cliente.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Guardar la fotografía de cada cliente en un almacén privado.
--
-- POR QUÉ EXISTE: El dueño pidió (27-dic-2026) reconocer a sus clientes
--            por su foto. Es dato personal: nunca es pública.
--
-- REGLAS:
--   - Un archivo por cliente: <empresa>/<cliente>.jpg, de 1 MB como máximo.
--   - La ve quien es miembro de la empresa; la pone, cambia o quita quien
--     puede editar clientes (clientes.editar) o el Dueño de la empresa.
--   - Solo se acepta si el cliente existe en esa empresa.
--   - Re-ejecutable. No cambia ninguna tabla.
--
-- DEPENDE DE: 01 a 55 (09 has_permission, 48 is_company_owner) y Storage de Supabase.
-- PROBADO EN: tests/foto_cliente.mjs
-- USADO EN:   services/erp/fotoClienteService.ts
-- =====================================================================

-- plpgsql y no sql: el uuid solo se convierte si el nombre tiene la forma correcta.
create or replace function app.customer_photo_access(p_name text, p_write boolean)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_company  uuid;
  v_customer uuid;
begin
  if auth.uid() is null
     or p_name !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$' then
    return false;
  end if;
  v_company  := split_part(p_name, '/', 1)::uuid;
  v_customer := replace(split_part(p_name, '/', 2), '.jpg', '')::uuid;
  if not exists (select 1 from public.customers where id = v_customer and company_id = v_company) then
    return false;
  end if;
  if p_write then
    return app.has_permission(v_company, 'clientes.editar') or app.is_company_owner(v_company);
  end if;
  return app.is_member(v_company) or app.is_company_owner(v_company);
end;
$$;

revoke all on function app.customer_photo_access(text, boolean) from public, anon;
grant execute on function app.customer_photo_access(text, boolean) to authenticated;

-- Fuera de Supabase (pruebas locales) no hay Storage: se omite.
do $do$
begin
  if to_regclass('storage.objects') is null then
    raise notice 'Sin Storage: no se crea el almacén de fotos.';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('fotos-clientes', 'fotos-clientes', false, 1048576, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

  drop policy if exists fotos_clientes_ver on storage.objects;
  create policy fotos_clientes_ver on storage.objects for select to authenticated
    using (bucket_id = 'fotos-clientes' and app.customer_photo_access(name, false));
  drop policy if exists fotos_clientes_poner on storage.objects;
  create policy fotos_clientes_poner on storage.objects for insert to authenticated
    with check (bucket_id = 'fotos-clientes' and app.customer_photo_access(name, true));
  drop policy if exists fotos_clientes_cambiar on storage.objects;
  create policy fotos_clientes_cambiar on storage.objects for update to authenticated
    using (bucket_id = 'fotos-clientes' and app.customer_photo_access(name, true))
    with check (bucket_id = 'fotos-clientes' and app.customer_photo_access(name, true));
  drop policy if exists fotos_clientes_quitar on storage.objects;
  create policy fotos_clientes_quitar on storage.objects for delete to authenticated
    using (bucket_id = 'fotos-clientes' and app.customer_photo_access(name, true));
end;
$do$;
