-- =====================================================================
-- 14_rpc_catalogo.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Crear un producto completo de una vez: producto, su
--            variante, presentaciones, códigos de barras y precio en la
--            lista principal.
--
-- POR QUÉ EXISTE: Desde la app serían 5 inserciones; si una falla a la
--            mitad quedan productos sin presentación, y como no hay
--            DELETE no se pueden limpiar. Aquí es todo o nada, con clave
--            de intento (un doble toque no crea dos productos).
--            Fase 2 de docs/ERP_APP.md.
--
-- ALCANCE: tipos presentacion, peso, medicamento y servicio. Talla y
--            color (varias variantes) y armado (caja surtida) llegan en
--            la fase 2b.
--
-- DEPENDE DE: 01 a 13.
-- USADO EN:   services/erp/productoService.ts (crearProducto).
-- =====================================================================

-- Cada presentación: { name, factor, barcode?, price? }.
create or replace function app.product_add_presentation(p_company uuid, p_product uuid, p_variant uuid,
                                                        p_list uuid, p_item jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  v_pres   uuid;
  v_code   text := nullif(app.normalize_barcode(coalesce(p_item->>'barcode', '')), '');
  v_price  numeric := round((p_item->>'price')::numeric, 2);
  v_owner  text;
begin
  insert into public.presentations (company_id, product_id, name, factor)
  values (p_company, p_product, trim(p_item->>'name'), (p_item->>'factor')::numeric)
  returning id into v_pres;

  if v_code is not null then
    select p.name into v_owner
      from public.barcodes b
      join public.presentations pr on pr.id = b.presentation_id
      join public.products p on p.id = pr.product_id
     where b.company_id = p_company and b.code = v_code and b.valid_to is null;
    if v_owner is not null then
      perform app.fail('CODIGO_EN_USO', v_owner);
    end if;
    insert into public.barcodes (company_id, code, presentation_id, variant_id)
    values (p_company, v_code, v_pres, p_variant);
  end if;

  if v_price is not null then
    perform app.require_permission(p_company, 'precios.editar');
    if v_price < 0 then
      perform app.fail('PRECIO_INVALIDO');
    end if;
    insert into public.prices (company_id, price_list_id, presentation_id, variant_id, price)
    values (p_company, p_list, v_pres, null, v_price);
  end if;
end;
$$;

create or replace function public.create_product(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing  uuid;
  v_kind      text := p_payload->>'kind';
  v_unit      text := coalesce(p_payload->>'base_unit', 'unidad');
  v_unit_kind text;
  v_pharma    jsonb := coalesce(p_payload->'pharma', '{}'::jsonb);
  v_ingr      uuid;
  v_product   uuid;
  v_variant   uuid;
  v_list      uuid;
  v_item      jsonb;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  v_existing := app.idem_begin(p_company, p_key, 'product', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;

  if v_kind not in ('presentacion', 'peso', 'medicamento', 'servicio') then
    perform app.fail('TIPO_NO_DISPONIBLE', coalesce(v_kind, ''));
  end if;
  select kind into v_unit_kind from public.units where code = v_unit;
  if v_unit_kind is null or (v_kind = 'peso') <> (v_unit_kind = 'peso') then
    perform app.fail('UNIDAD_INVALIDA', v_unit);
  end if;
  if jsonb_typeof(p_payload->'presentations') <> 'array' or jsonb_array_length(p_payload->'presentations') = 0 then
    perform app.fail('SIN_PRESENTACIONES');
  end if;
  if (p_payload->>'category_id') is not null and not exists (
       select 1 from public.categories where id = (p_payload->>'category_id')::uuid and company_id = p_company) then
    perform app.fail('CATEGORIA_INVALIDA');
  end if;

  -- Principio activo: se reutiliza por nombre dentro de la empresa.
  if nullif(trim(v_pharma->>'active_ingredient'), '') is not null then
    insert into public.active_ingredients (company_id, name)
    values (p_company, trim(v_pharma->>'active_ingredient'))
    on conflict (company_id, name) do update set name = excluded.name
    returning id into v_ingr;
  end if;

  insert into public.products (company_id, category_id, kind, name, brand, base_unit, controls_expiry,
                               active_ingredient_id, concentration, pharmaceutical_form, laboratory,
                               sanitary_registry, sale_condition, requires_cold)
  values (p_company, (p_payload->>'category_id')::uuid, v_kind, trim(p_payload->>'name'),
          nullif(trim(p_payload->>'brand'), ''), v_unit,
          v_kind = 'medicamento' or coalesce((p_payload->>'controls_expiry')::boolean, false),
          v_ingr, nullif(trim(v_pharma->>'concentration'), ''), nullif(trim(v_pharma->>'form'), ''),
          nullif(trim(v_pharma->>'laboratory'), ''), nullif(trim(v_pharma->>'sanitary_registry'), ''),
          coalesce(nullif(v_pharma->>'sale_condition', ''), 'libre'),
          coalesce((v_pharma->>'requires_cold')::boolean, false))
  returning id into v_product;

  insert into public.product_variants (company_id, product_id, sku, name, min_stock)
  values (p_company, v_product,
          coalesce(nullif(upper(trim(p_payload->>'sku')), ''), app.next_number(p_company, 'P')),
          trim(p_payload->>'name'), coalesce((p_payload->>'min_stock')::numeric, 0))
  returning id into v_variant;

  select id into v_list from public.price_lists where company_id = p_company and is_default;
  for v_item in select * from jsonb_array_elements(p_payload->'presentations') loop
    perform app.product_add_presentation(p_company, v_product, v_variant, v_list, v_item);
  end loop;

  perform app.idem_finish(p_company, p_key, v_product);
  perform app.audit(p_company, 'producto.crear', 'products', v_product::text, null, p_payload);
  return v_product;
end;
$$;

revoke execute on function app.product_add_presentation(uuid, uuid, uuid, uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.create_product(uuid, uuid, jsonb) from public, anon;
grant execute on function public.create_product(uuid, uuid, jsonb) to authenticated;
