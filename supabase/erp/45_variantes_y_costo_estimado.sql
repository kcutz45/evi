-- =====================================================================
-- 45_variantes_y_costo_estimado.sql — Variantes una por una y costo estimado
-- ---------------------------------------------------------------------
-- PROPÓSITO: (1) save_variant: crea o corrige una variante (sabor, color…)
--            de un producto, cada una con sus códigos de barras y, si se
--            quiere, su propio precio en la lista principal.
--            (2) set_estimated_cost: el costo estimado de un producto que
--            todavía no tiene existencia.
--
-- POR QUÉ EXISTE: El cliente pidió (17-dic-2026) dejar de escribir los
--            sabores separados por coma: cada sabor tiene sus propios
--            códigos (QR o barras) y algunos cuestan distinto. También
--            pidió poner un costo estimado al crear el producto; la primera
--            compra lo reemplaza (app.cost_in promedia con existencia 0).
--
-- Las tablas ya lo permitían (barcodes.variant_id, prices.variant_id) y
-- Vender ya cobra el precio propio del sabor (precios_sabor, 32).
--
-- DEPENDE DE: 02, 03, 04 (tablas), 09 (idem, fail, audit), 12 (price_allowed)
-- USADO EN:   src/services/erp/varianteService.ts, productoService.ts
-- Se puede correr más de una vez.
-- =====================================================================

-- Códigos y precio de una variante en cada presentación:
-- items: [{ presentation_id, barcode?, price? }]. price null = usa el precio
-- general; un número = precio propio en la lista principal (desde 1).
create or replace function app.variant_items(p_company uuid, p_product uuid, p_variant uuid, p_items jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  v_item  jsonb;
  v_pres  uuid;
  v_code  text;
  v_price numeric;
  v_list  uuid := (select id from public.price_lists where company_id = p_company and is_default);
  v_owner text;
begin
  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_pres := (v_item->>'presentation_id')::uuid;
    if not exists (select 1 from public.presentations
                    where id = v_pres and product_id = p_product and company_id = p_company and valid_to is null) then
      perform app.fail('PRESENTACION_INVALIDA');
    end if;

    v_code := nullif(app.normalize_barcode(coalesce(v_item->>'barcode', '')), '');
    if v_code is not null then
      if char_length(v_code) not between 4 and 64 or v_code !~ '^[ -~]+$' then
        perform app.fail('CODIGO_INVALIDO');
      end if;
      select p.name into v_owner
        from public.barcodes b
        join public.presentations pr on pr.id = b.presentation_id
        join public.products p on p.id = pr.product_id
       where b.company_id = p_company and b.code = v_code and b.valid_to is null
         and not (b.presentation_id = v_pres and b.variant_id = p_variant);
      if v_owner is not null then
        perform app.fail('CODIGO_EN_USO', v_owner);
      end if;
      insert into public.barcodes (company_id, code, presentation_id, variant_id)
      select p_company, v_code, v_pres, p_variant
       where not exists (select 1 from public.barcodes
                          where company_id = p_company and code = v_code and valid_to is null);
    end if;

    -- Sin la llave "price" no se toca el precio; con null se quita el propio.
    continue when not (v_item ? 'price');
    perform app.require_permission(p_company, 'precios.editar');
    v_price := round((v_item->>'price')::numeric, 2);
    update public.prices set valid_to = clock_timestamp()
     where company_id = p_company and price_list_id = v_list and presentation_id = v_pres
       and variant_id = p_variant and valid_to is null;
    continue when v_price is null;
    if v_price < 0 then
      perform app.fail('PRECIO_INVALIDO');
    end if;
    if not app.price_allowed(p_company, v_pres, p_variant, v_price, null) then
      perform app.fail('PRECIO_BAJO_COSTO', v_price::text);
    end if;
    insert into public.prices (company_id, price_list_id, presentation_id, variant_id, min_qty, price)
    values (p_company, v_list, v_pres, p_variant, 1, v_price);
  end loop;
end;
$$;

-- Payload: { product_id, variant_id?, name, main_name?, items: [...] }.
-- Sin variant_id crea una variante nueva (SKU del producto + número).
-- main_name: si el producto todavía tiene una sola variante sin nombre
-- propio, se le pone ese nombre (la que ya existía pasa a ser un sabor).
create or replace function public.save_variant(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_product  uuid := (p_payload->>'product_id')::uuid;
  v_id       uuid := nullif(p_payload->>'variant_id', '')::uuid;
  v_name     text := nullif(trim(coalesce(p_payload->>'name', '')), '');
  v_main     text := nullif(trim(coalesce(p_payload->>'main_name', '')), '');
  v_base     text;
  v_next     integer;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  v_existing := app.idem_begin(p_company, p_key, 'variant', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  if v_name is null or char_length(v_name) > 40 or (v_main is not null and char_length(v_main) > 40) then
    perform app.fail('NOMBRE_REQUERIDO');
  end if;
  if not exists (select 1 from public.products where id = v_product and company_id = p_company) then
    perform app.fail('PRODUCTO_INVALIDO');
  end if;
  if exists (select 1 from public.product_variants
              where product_id = v_product and not archived and lower(name) = lower(v_name)
                and id is distinct from v_id) then
    perform app.fail('VARIANTE_REPETIDA', v_name);
  end if;

  if v_main is not null then
    update public.product_variants set name = v_main
     where id = (select id from public.product_variants
                  where product_id = v_product and company_id = p_company and not archived
                  order by created_at limit 1);
  end if;

  if v_id is null then
    select p.sku into v_base from public.product_variants p
     where p.product_id = v_product order by p.created_at limit 1;
    -- El número más alto que ya use el producto (también archivados): el SKU es único.
    select coalesce(max(substring(sku from char_length(v_base) + 2)::int), 1) + 1 into v_next
      from public.product_variants
     where product_id = v_product and starts_with(sku, v_base || '-')
       and substring(sku from char_length(v_base) + 2) ~ '^[0-9]{1,6}$';
    insert into public.product_variants (company_id, product_id, sku, name, min_stock)
    select p_company, v_product, v_base || '-' || lpad(v_next::text, 2, '0'), v_name, 0
    returning id into v_id;
  else
    update public.product_variants set name = v_name
     where id = v_id and product_id = v_product and company_id = p_company and not archived;
    if not found then
      perform app.fail('VARIANTE_NO_EXISTE');
    end if;
  end if;

  perform app.variant_items(p_company, v_product, v_id, p_payload->'items');
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'variante.guardar', 'product_variants', v_id::text, null, p_payload);
  return v_id;
end;
$$;

revoke execute on function public.save_variant(uuid, uuid, jsonb) from public, anon;
grant execute on function public.save_variant(uuid, uuid, jsonb) to authenticated;

-- Costo estimado por unidad base, para todas las variantes del producto.
-- Solo mientras no haya existencia: con existencia el costo es el real.
create or replace function public.set_estimated_cost(p_company uuid, p_product uuid, p_cost numeric)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'precios.editar');
  if p_cost is null or p_cost < 0 then
    perform app.fail('COSTO_INVALIDO');
  end if;
  if not exists (select 1 from public.products where id = p_product and company_id = p_company) then
    perform app.fail('PRODUCTO_INVALIDO');
  end if;
  if exists (select 1 from public.variant_costs vc
               join public.product_variants v on v.id = vc.variant_id
              where v.product_id = p_product and vc.company_id = p_company and vc.qty_on_hand > 0) then
    perform app.fail('COSTO_CON_EXISTENCIA');
  end if;
  insert into public.variant_costs (company_id, variant_id, avg_cost, last_cost, qty_on_hand)
  select p_company, v.id, round(p_cost, 4), 0, 0
    from public.product_variants v
   where v.product_id = p_product and v.company_id = p_company
  on conflict (company_id, variant_id) do update
     set avg_cost = excluded.avg_cost, updated_at = now();
  perform app.audit(p_company, 'costo.estimar', 'products', p_product::text, null,
                    jsonb_build_object('cost', p_cost));
end;
$$;

revoke execute on function public.set_estimated_cost(uuid, uuid, numeric) from public, anon;
grant execute on function public.set_estimated_cost(uuid, uuid, numeric) to authenticated;
