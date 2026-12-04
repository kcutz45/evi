-- =====================================================================
-- 17_rpc_categorias.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Categorías del catálogo (Bebidas → Gaseosas) y asignarle
--            una categoría a un producto.
--
-- POR QUÉ EXISTE: La tabla (02_catalogo.sql) permite cualquier árbol y
--            su unique no frena "Bebidas" dos veces en la raíz (parent
--            null). Aquí se cuida: dos niveles como máximo, nombres sin
--            repetir (sin importar mayúsculas), categoría de la misma
--            empresa y bitácora. Fase 2b de docs/ERP_APP.md.
--
-- REGLAS:
--   - Dos niveles: categoría y subcategoría.
--   - Archivar una categoría archiva sus subcategorías. Los productos
--     conservan su categoría (no se pierde el historial de reportes).
--   - Recuperar una subcategoría exige que su categoría esté activa.
--
-- DEPENDE DE: 01 a 16.
-- USADO EN:   services/erp/categoriaService.ts
-- =====================================================================

-- Payload: { id?, name, parent_id?, archived? }. Sin id crea una nueva.
create or replace function public.save_category(p_company uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id      uuid := (p_payload->>'id')::uuid;
  v_name    text := nullif(trim(p_payload->>'name'), '');
  v_parent  uuid := (p_payload->>'parent_id')::uuid;
  v_archive boolean := coalesce((p_payload->>'archived')::boolean, false);
  v_row     public.categories%rowtype;
  v_padre   public.categories%rowtype;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  if v_name is null or char_length(v_name) > 60 then
    perform app.fail('NOMBRE_REQUERIDO');
  end if;
  if v_id is not null then
    select * into v_row from public.categories where id = v_id and company_id = p_company;
    if v_row.id is null then
      perform app.fail('CATEGORIA_INVALIDA');
    end if;
  end if;

  if v_parent is not null then
    select * into v_padre from public.categories where id = v_parent and company_id = p_company;
    if v_padre.id is null or v_parent = v_id then
      perform app.fail('CATEGORIA_INVALIDA');
    end if;
    if v_padre.parent_id is not null or exists (select 1 from public.categories where parent_id = v_id) then
      perform app.fail('CATEGORIA_NIVEL');
    end if;
    if v_padre.archived and not v_archive then
      perform app.fail('CATEGORIA_ARCHIVADA', v_padre.name);
    end if;
  end if;

  if exists (select 1 from public.categories
              where company_id = p_company and parent_id is not distinct from v_parent
                and lower(name) = lower(v_name) and id is distinct from v_id) then
    perform app.fail('CATEGORIA_REPETIDA', v_name);
  end if;

  if v_id is null then
    insert into public.categories (company_id, parent_id, name) values (p_company, v_parent, v_name)
    returning id into v_id;
    perform app.audit(p_company, 'categoria.crear', 'categories', v_id::text, null, p_payload);
    return v_id;
  end if;

  update public.categories set name = v_name, parent_id = v_parent, archived = v_archive where id = v_id;
  if v_archive then
    update public.categories set archived = true where parent_id = v_id and not archived;
  end if;
  perform app.audit(p_company, 'categoria.editar', 'categories', v_id::text,
                    jsonb_build_object('name', v_row.name, 'parent_id', v_row.parent_id, 'archived', v_row.archived),
                    p_payload);
  return v_id;
end;
$$;

-- p_category null = quitarle la categoría.
create or replace function public.set_product_category(p_company uuid, p_product uuid, p_category uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_before uuid;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  if p_category is not null and not exists (
       select 1 from public.categories where id = p_category and company_id = p_company and not archived) then
    perform app.fail('CATEGORIA_INVALIDA');
  end if;
  select category_id into v_before from public.products where id = p_product and company_id = p_company;
  if not found then
    perform app.fail('PRODUCTO_INVALIDO');
  end if;
  update public.products set category_id = p_category where id = p_product;
  perform app.audit(p_company, 'producto.categoria', 'products', p_product::text,
                    jsonb_build_object('category_id', v_before), jsonb_build_object('category_id', p_category));
end;
$$;

revoke execute on function public.save_category(uuid, jsonb) from public, anon;
revoke execute on function public.set_product_category(uuid, uuid, uuid) from public, anon;
grant execute on function public.save_category(uuid, jsonb) to authenticated;
grant execute on function public.set_product_category(uuid, uuid, uuid) to authenticated;
