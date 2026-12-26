-- =====================================================================
-- 52_guardar_presentacion.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: save_presentation: agrega una presentación a un producto que
--            ya existe, o corrige su nombre y cuánto contiene.
--
-- POR QUÉ EXISTE: El dueño (26-dic-2026): solo se podían definir al crear
--            el producto; un «12» mal escrito no tenía arreglo.
--
-- REGLAS:
--   - Cambiar solo el nombre edita la misma fila.
--   - Cambiar el contenido cierra la presentación y crea otra (02, P01):
--     lo ya vendido y comprado conserva el contenido que tenía. Sus
--     precios y códigos vigentes pasan a la nueva.
--   - Con otro contenido el mismo precio puede quedar bajo el costo: se
--     revisa igual que al cambiar un precio, y pide precios.editar.
--   - La unidad base siempre contiene 1.
--   - No se cambia el contenido si está en un combo sin terminar o en un
--     pedido por recibir.
--
-- DEPENDE DE: 02, 04, 06, 09 (idem, fail, audit), 12 (price_allowed), 32.
-- USADO EN:   src/services/erp/presentacionService.ts
-- Se puede correr más de una vez.
-- =====================================================================

-- Falla si un combo sin terminar o un pedido por recibir la usa.
create or replace function app.presentation_free(p_company uuid, p_presentation uuid)
returns void language plpgsql set search_path = '' as $$
declare
  v_en_uso text;
begin
  select p.name into v_en_uso
    from public.promotion_items i join public.promotions p on p.id = i.promotion_id
   where i.presentation_id = p_presentation and p.company_id = p_company
     and p.status not in ('terminada', 'anulada')
   limit 1;
  if v_en_uso is not null then
    perform app.fail('PRESENTACION_EN_COMBO', v_en_uso);
  end if;
  select coalesce(o.number, 'en borrador') into v_en_uso
    from public.purchase_order_lines l join public.purchase_orders o on o.id = l.order_id
   where l.presentation_id = p_presentation and o.company_id = p_company
     and o.status in ('borrador', 'confirmada', 'recibida_parcial') and l.qty_received < l.quantity
   limit 1;
  if v_en_uso is not null then
    perform app.fail('PRESENTACION_EN_PEDIDO', v_en_uso);
  end if;
end;
$$;

-- Cierra la presentación y crea otra igual con el contenido nuevo.
create or replace function app.presentation_replace(p_old public.presentations, p_name text, p_factor numeric)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_ahora timestamptz := clock_timestamp();
  v_new   uuid;
  v_price public.prices%rowtype;
begin
  update public.presentations set valid_to = v_ahora where id = p_old.id;
  insert into public.presentations (company_id, product_id, name, factor, is_assorted, sellable, purchasable, sell_only_sealed, replaces_id)
  values (p_old.company_id, p_old.product_id, p_name, p_factor, p_old.is_assorted, p_old.sellable, p_old.purchasable, p_old.sell_only_sealed, p_old.id)
  returning id into v_new;

  for v_price in update public.prices set valid_to = v_ahora
                  where presentation_id = p_old.id and valid_to is null returning * loop
    if not app.price_allowed(p_old.company_id, v_new, v_price.variant_id, v_price.price, v_price.approval_id) then
      perform app.fail('PRECIO_BAJO_COSTO', v_price.price::text);
    end if;
    insert into public.prices (company_id, price_list_id, presentation_id, variant_id, min_qty, price, approval_id)
    values (v_price.company_id, v_price.price_list_id, v_new, v_price.variant_id, v_price.min_qty, v_price.price, v_price.approval_id);
  end loop;

  update public.barcodes set valid_to = v_ahora where presentation_id = p_old.id and valid_to is null;
  insert into public.barcodes (company_id, code, presentation_id, variant_id, is_internal)
  select company_id, code, v_new, variant_id, is_internal
    from public.barcodes where presentation_id = p_old.id and valid_to = v_ahora;

  update public.products set pos_scan_presentation_id = v_new
   where id = p_old.product_id and pos_scan_presentation_id = p_old.id;
  return v_new;
end;
$$;

-- Payload: { product_id, presentation_id?, name, factor, price? }.
-- price: solo al agregar, en la lista principal. Devuelve el id vigente.
create or replace function public.save_presentation(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_product  uuid := (p_payload->>'product_id')::uuid;
  v_id       uuid := nullif(p_payload->>'presentation_id', '')::uuid;
  v_name     text := nullif(trim(coalesce(p_payload->>'name', '')), '');
  v_factor   numeric := round((p_payload->>'factor')::numeric, 3);
  v_price    numeric := round((p_payload->>'price')::numeric, 2);
  v_old      public.presentations%rowtype;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  v_existing := app.idem_begin(p_company, p_key, 'presentation', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  if v_name is null or char_length(v_name) > 40 then
    perform app.fail('NOMBRE_REQUERIDO');
  end if;
  if v_factor is null or v_factor <= 0 or v_factor > 1000000 then
    perform app.fail('CONTENIDO_INVALIDO');
  end if;
  -- De una en una por producto.
  perform 1 from public.products where id = v_product and company_id = p_company for update;
  if not found then
    perform app.fail('PRODUCTO_INVALIDO');
  end if;
  if exists (select 1 from public.presentations
              where product_id = v_product and valid_to is null and lower(name) = lower(v_name)
                and id is distinct from v_id) then
    perform app.fail('PRESENTACION_REPETIDA', v_name);
  end if;

  if v_id is null then
    insert into public.presentations (company_id, product_id, name, factor)
    values (p_company, v_product, v_name, v_factor) returning id into v_id;
    if v_price is not null then
      perform app.require_permission(p_company, 'precios.editar');
      if v_price < 0 then
        perform app.fail('PRECIO_INVALIDO');
      end if;
      if not app.price_allowed(p_company, v_id, null, v_price, null) then
        perform app.fail('PRECIO_BAJO_COSTO', v_price::text);
      end if;
      insert into public.prices (company_id, price_list_id, presentation_id, price)
      select p_company, l.id, v_id, v_price from public.price_lists l where l.company_id = p_company and l.is_default;
    end if;
  else
    select * into v_old from public.presentations
     where id = v_id and product_id = v_product and company_id = p_company and valid_to is null;
    if v_old.id is null then
      perform app.fail('PRESENTACION_INVALIDA');
    end if;
    if v_old.factor = v_factor then
      update public.presentations set name = v_name where id = v_id;
    else
      if v_old.factor = 1 and not exists (select 1 from public.presentations
           where product_id = v_product and id <> v_id and valid_to is null and factor = 1) then
        perform app.fail('PRESENTACION_BASE_CONTENIDO');
      end if;
      if exists (select 1 from public.prices where presentation_id = v_id and valid_to is null) then
        perform app.require_permission(p_company, 'precios.editar');
      end if;
      perform app.presentation_free(p_company, v_id);
      v_id := app.presentation_replace(v_old, v_name, v_factor);
    end if;
  end if;

  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'presentacion.guardar', 'presentations', v_id::text,
                    case when v_old.id is not null then jsonb_build_object('id', v_old.id, 'name', v_old.name, 'factor', v_old.factor) end,
                    p_payload);
  return v_id;
end;
$$;

revoke execute on function app.presentation_free(uuid, uuid) from public, anon, authenticated;
revoke execute on function app.presentation_replace(public.presentations, text, numeric) from public, anon, authenticated;
revoke execute on function public.save_presentation(uuid, uuid, jsonb) from public, anon;
grant execute on function public.save_presentation(uuid, uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
