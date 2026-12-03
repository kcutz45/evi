-- =====================================================================
-- 16_rpc_precios.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Editar precios después de crear el producto: listas de
--            precios ("Público", "Mayorista", "Tienditas"…) y escalas
--            por cantidad (desde 1 a Q2.00, desde 12 a Q1.75).
--
-- POR QUÉ EXISTE: Cambiar un precio es cerrar el vigente y crear otro
--            (queda la historia, 04_terceros_precios.sql). Desde la app
--            serían varias escrituras; si una falla a la mitad, la
--            presentación queda sin precio. Aquí es todo o nada, con
--            clave de intento y bitácora. Fase 2b de docs/ERP_APP.md.
--
-- REGLAS:
--   - La lista principal necesita el precio "desde 1" si tiene escalas:
--     es el que se cobra cuando el cliente no tiene otra lista.
--   - Las demás listas pueden traer solo escalas grandes (Mayorista
--     desde 12); por debajo se cobra la principal (app.list_price).
--   - Un precio por debajo del costo promedio se rechaza
--     (app.price_allowed): eso es una liquidación con autorización.
--   - La lista principal no se archiva.
--
-- DEPENDE DE: 01 a 15.
-- USADO EN:   services/erp/precioService.ts
-- =====================================================================

-- Payload: { price_list_id, presentation_id, scales: [{ min_qty, price }] }
-- scales vacío = la presentación deja de tener precio en esa lista.
create or replace function public.set_prices(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_list     uuid := (p_payload->>'price_list_id')::uuid;
  v_pres     uuid := (p_payload->>'presentation_id')::uuid;
  v_scales   jsonb := p_payload->'scales';
  v_default  boolean;
  v_before   jsonb;
  v_item     jsonb;
begin
  perform app.require_permission(p_company, 'precios.editar');
  v_existing := app.idem_begin(p_company, p_key, 'price', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;

  select is_default into v_default from public.price_lists
   where id = v_list and company_id = p_company and not archived;
  if v_default is null then
    perform app.fail('LISTA_INVALIDA');
  end if;
  if not exists (select 1 from public.presentations
                  where id = v_pres and company_id = p_company and valid_to is null) then
    perform app.fail('PRESENTACION_INVALIDA');
  end if;
  if jsonb_typeof(v_scales) is distinct from 'array' or jsonb_array_length(v_scales) > 10 then
    perform app.fail('ESCALAS_INVALIDAS');
  end if;
  if exists (select 1 from jsonb_array_elements(v_scales) s
              where (s->>'min_qty')::numeric <= 0 or (s->>'price')::numeric < 0
                 or s->>'min_qty' is null or s->>'price' is null) then
    perform app.fail('PRECIO_INVALIDO');
  end if;
  if (select count(distinct (s->>'min_qty')::numeric) <> count(*) from jsonb_array_elements(v_scales) s) then
    perform app.fail('ESCALA_REPETIDA');
  end if;
  if v_default and jsonb_array_length(v_scales) > 0 and not exists (
       select 1 from jsonb_array_elements(v_scales) s where (s->>'min_qty')::numeric = 1) then
    perform app.fail('ESCALA_SIN_BASE');
  end if;

  -- Cerrar los vigentes. clock_timestamp(): siempre después de su
  -- valid_from, aunque se hayan creado en esta misma transacción.
  with cerrados as (
    update public.prices set valid_to = clock_timestamp()
     where company_id = p_company and price_list_id = v_list and presentation_id = v_pres
       and variant_id is null and valid_to is null
    returning min_qty, price)
  select coalesce(jsonb_agg(jsonb_build_object('min_qty', min_qty, 'price', price) order by min_qty), '[]')
    into v_before from cerrados;

  for v_item in select * from jsonb_array_elements(v_scales) loop
    if not app.price_allowed(p_company, v_pres, null, round((v_item->>'price')::numeric, 2), null) then
      perform app.fail('PRECIO_BAJO_COSTO', v_item->>'price');
    end if;
    insert into public.prices (company_id, price_list_id, presentation_id, variant_id, min_qty, price)
    values (p_company, v_list, v_pres, null, (v_item->>'min_qty')::numeric, round((v_item->>'price')::numeric, 2));
  end loop;

  perform app.idem_finish(p_company, p_key, v_pres);
  perform app.audit(p_company, 'precio.cambiar', 'presentations', v_pres::text,
                    jsonb_build_object('price_list_id', v_list, 'scales', v_before), p_payload);
  return v_pres;
end;
$$;

-- Payload: { id?, name, archived? }. Sin id crea una lista nueva.
create or replace function public.save_price_list(p_company uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id      uuid := (p_payload->>'id')::uuid;
  v_name    text := nullif(trim(p_payload->>'name'), '');
  v_archive boolean := coalesce((p_payload->>'archived')::boolean, false);
  v_row     public.price_lists%rowtype;
begin
  perform app.require_permission(p_company, 'precios.editar');
  if v_name is null then
    perform app.fail('NOMBRE_REQUERIDO');
  end if;
  if exists (select 1 from public.price_lists
              where company_id = p_company and lower(name) = lower(v_name) and id is distinct from v_id) then
    perform app.fail('LISTA_REPETIDA', v_name);
  end if;

  if v_id is null then
    insert into public.price_lists (company_id, name) values (p_company, v_name) returning id into v_id;
    perform app.audit(p_company, 'lista_precios.crear', 'price_lists', v_id::text, null, p_payload);
    return v_id;
  end if;

  select * into v_row from public.price_lists where id = v_id and company_id = p_company;
  if v_row.id is null then
    perform app.fail('LISTA_INVALIDA');
  end if;
  if v_row.is_default and v_archive then
    perform app.fail('LISTA_PRINCIPAL');
  end if;
  update public.price_lists set name = v_name, archived = v_archive where id = v_id;
  perform app.audit(p_company, 'lista_precios.editar', 'price_lists', v_id::text,
                    jsonb_build_object('name', v_row.name, 'archived', v_row.archived), p_payload);
  return v_id;
end;
$$;

revoke execute on function public.set_prices(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.save_price_list(uuid, jsonb) from public, anon;
grant execute on function public.set_prices(uuid, uuid, jsonb) to authenticated;
grant execute on function public.save_price_list(uuid, jsonb) to authenticated;
