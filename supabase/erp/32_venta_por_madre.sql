-- =====================================================================
-- 32_venta_por_madre.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Vender por producto madre: buscar devuelve el producto con
--            todas sus presentaciones y sabores (con existencia por
--            bodega), una línea puede llevar varios sabores y salir de
--            varias bodegas, y cada producto guarda su forma habitual de
--            escanear (docena, o preguntar).
--
-- POR QUÉ EXISTE: docs/ERP_PUNTO_VENTA_ESTUDIO.md §2, §7, §12b y §13
--            (simulación: 23 casos y 80,000 ventas al azar).
--
-- REGLAS:
--   - El precio vive en el madre (presentación); el costo, en cada sabor.
--   - Forma A: la pantalla manda «1 docena + 2 unidades», nunca un
--     precio prorrateado. El servidor cobra cada línea con app.list_price.
--   - Una línea puede traer "components": [{variant_id, location_id?,
--     base_qty}] y deben sumar cantidad × factor. Presentación surtida:
--     cualquier sabor del madre. No surtida: todos del sabor de la línea
--     (sirve para sacar de dos bodegas).
--   - Se vende desde cualquier ubicación marcada «se vende desde aquí»
--     (is_sellable). El orden de recorrido es locations.pick_order.
--   - Solo lectura en pos_search. Re-ejecutable.
--
-- DEPENDE DE: 01 a 31.
-- USADO EN:   services/erp/ventaService.ts
-- =====================================================================

-- ---------------------------------------------------------------------
-- Columnas nuevas
-- ---------------------------------------------------------------------
-- Orden en que se recorren las bodegas al sacar mercadería (menor primero).
alter table public.locations add column if not exists pick_order smallint not null default 100;

-- Forma habitual al escanear el código de unidad: null = preguntar.
alter table public.products
  add column if not exists pos_scan_presentation_id uuid references public.presentations(id) on delete set null;
create index if not exists products_pos_scan_presentation_idx on public.products (pos_scan_presentation_id)
  where pos_scan_presentation_id is not null;

-- El dueño ordena el recorrido desde Bodegas (mismas reglas de fila que el resto de locations).
grant update (pick_order) on public.locations to authenticated;

-- ---------------------------------------------------------------------
-- Ayudante: ubicación desde donde se puede vender.
-- ---------------------------------------------------------------------
create or replace function app.sellable_location(p_company uuid, p_location uuid)
returns uuid language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.locations
                  where id = p_location and company_id = p_company and is_sellable and not archived) then
    perform app.fail('UBICACION_NO_VENDIBLE', coalesce(p_location::text, 'null'));
  end if;
  return p_location;
end;
$$;

-- ---------------------------------------------------------------------
-- Saca la mercadería de una línea (reemplaza la de 10_rpc_ventas_caja).
-- Sin componentes: igual que antes (un sabor, ubicación de la caja).
-- Con componentes: cada uno con su sabor y su bodega.
-- ---------------------------------------------------------------------
create or replace function app.sale_issue_line(
  p_company uuid, p_sale uuid, p_line uuid, p_pres public.presentations, p_prod public.products,
  p_variant uuid, p_lot uuid, p_base_qty numeric, p_components jsonb, p_from uuid, p_to uuid)
returns numeric language plpgsql set search_path = '' as $$
declare
  c        jsonb;
  v_cost   numeric := 0;
  v_part   numeric;
  v_sum    numeric := 0;
  v_qty    numeric;
  v_var    uuid;
  v_from   uuid;
  v_lot    uuid;
  v_comp   jsonb;
  v_uuid   constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
begin
  if p_prod.kind = 'servicio' then
    return 0;
  end if;
  -- "components": null llega como jsonb null (no SQL NULL): se trata como vacío.
  if p_components is null or jsonb_typeof(p_components) = 'null' then
    v_comp := '[]'::jsonb;
  elsif jsonb_typeof(p_components) = 'array' then
    v_comp := p_components;
  else
    perform app.fail('SABOR_INVALIDO', 'components debe ser una lista');
  end if;
  if jsonb_array_length(v_comp) = 0 then
    if p_pres.is_assorted then
      perform app.fail('CAJA_SURTIDA_INCOMPLETA', '0 de ' || p_base_qty);
    end if;
    return app.issue_stock(p_company, p_variant, p_lot, p_from, p_to, p_base_qty, 'sale', p_sale, p_line);
  end if;
  -- Siempre en el mismo orden: dos cajas con los mismos sabores no se bloquean entre sí.
  for c in select value from jsonb_array_elements(v_comp) as t(value)
            order by value->>'variant_id', value->>'location_id', value->>'lot_id' loop
    if coalesce(c->>'variant_id', '') !~ v_uuid
       or (c->>'location_id' is not null and c->>'location_id' !~ v_uuid)
       or (c->>'lot_id' is not null and c->>'lot_id' !~ v_uuid)
       or jsonb_typeof(c->'base_qty') is distinct from 'number' then
      perform app.fail('SABOR_INVALIDO', 'componente mal formado');
    end if;
    v_qty := (c->>'base_qty')::numeric;
    v_var := (c->>'variant_id')::uuid;
    -- Tres decimales como stock_levels; nada que se redondee a cero.
    if v_qty < 0.001 or v_qty <> round(v_qty, 3) or not exists (
         select 1 from public.product_variants
          where id = v_var and product_id = p_prod.id and not archived) then
      perform app.fail('SABOR_INVALIDO');
    end if;
    -- Presentación cerrada: todo sale del sabor de la línea.
    if not p_pres.is_assorted and v_var is distinct from p_variant then
      perform app.fail('SABOR_INVALIDO', 'una presentación cerrada lleva un solo sabor');
    end if;
    v_from := case when c->>'location_id' is null then p_from
                   else app.sellable_location(p_company, (c->>'location_id')::uuid) end;
    -- Presentación cerrada: si la línea eligió lote, vale para sus componentes.
    v_lot := coalesce((c->>'lot_id')::uuid, case when not p_pres.is_assorted then p_lot end);
    v_part := app.issue_stock(p_company, v_var, v_lot, v_from, p_to, v_qty, 'sale', p_sale, p_line);
    if p_pres.is_assorted then
      insert into public.sale_line_components (sale_line_id, variant_id, lot_id, base_qty, unit_cost)
      values (p_line, v_var, v_lot, v_qty, round(v_part / v_qty, 4));
    end if;
    v_cost := v_cost + v_part;
    v_sum := v_sum + v_qty;
  end loop;
  if v_sum <> p_base_qty then
    perform app.fail('CAJA_SURTIDA_INCOMPLETA', v_sum || ' de ' || p_base_qty);
  end if;
  return v_cost;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: buscar para vender, por producto madre.
-- Texto: cada palabra debe aparecer en el nombre, la marca o algún sabor
-- («jumbo 2.5»). Código: devuelve ese madre y qué presentación y sabor
-- leyó el lector.
-- {"ubicaciones": [{id, nombre}],            ← en orden de recorrido
--  "codigo": null | {producto_id, presentacion_id, variante_id},
--  "no_vendible": bool,
--  "productos": [{producto_id, nombre, marca, controla_vencimiento,
--     habitual (presentación al escanear o null),
--     presentaciones: [{id, nombre, factor, surtida, precios:[{desde, precio}]}],
--     variantes: [{id, nombre, existencias: {ubicacion_id: cantidad}}],
--     precios_sabor: [{variante_id, presentacion_id, precios}]}]}
-- ---------------------------------------------------------------------
create or replace function app.pos_product_json(p_company uuid, p_list uuid, p_product uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'producto_id', p.id, 'nombre', p.name, 'marca', p.brand, 'controla_vencimiento', p.controls_expiry,
    'habitual', p.pos_scan_presentation_id,
    'presentaciones', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', pr.id, 'nombre', pr.name, 'factor', pr.factor, 'surtida', pr.is_assorted,
               'precios', app.pos_price_tiers(p_company, p_list, pr.id, null))
             order by pr.factor)
        from public.presentations pr
       where pr.product_id = p.id and pr.valid_to is null and pr.sellable), '[]'::jsonb),
    -- Existencias de todos los sabores en una sola pasada. Sin vencimiento, solo la fila
    -- sin lote (la que saca issue_stock); con vencimiento, lotes vigentes y no bloqueados.
    'variantes', coalesce((
      select jsonb_agg(jsonb_build_object('id', v.id, 'nombre', v.name,
                                          'existencias', coalesce(e.ex, '{}'::jsonb))
             order by v.name)
        from public.product_variants v
        left join (
          select x.variant_id, jsonb_object_agg(x.location_id, x.cantidad) as ex
            from (select s.variant_id, s.location_id, sum(s.quantity) as cantidad
                    from public.stock_levels s
                    join public.product_variants pv on pv.id = s.variant_id and pv.product_id = p.id
                    join public.locations l on l.id = s.location_id
                    left join public.lots lt on lt.id = s.lot_id
                   where s.company_id = p_company and s.quantity > 0 and l.is_sellable and not l.archived
                     and case when p.controls_expiry
                              then lt.id is not null and not lt.blocked
                                   and (lt.expiry_date is null or lt.expiry_date >= app.gt_today())
                              else s.lot_id is null end
                   group by s.variant_id, s.location_id) x
           group by x.variant_id) e on e.variant_id = v.id
       where v.product_id = p.id and not v.archived), '[]'::jsonb),
    -- Precios distintos por sabor (raros): solo donde existen.
    'precios_sabor', coalesce((
      select jsonb_agg(jsonb_build_object(
               'variante_id', x.variant_id, 'presentacion_id', x.presentation_id,
               'precios', app.pos_price_tiers(p_company, p_list, x.presentation_id, x.variant_id)))
        from (select distinct pc.variant_id, pc.presentation_id
                from public.prices pc
                join public.presentations pr on pr.id = pc.presentation_id
               where pr.product_id = p.id and pr.valid_to is null and pr.sellable
                 and pc.variant_id is not null and pc.valid_to is null) x), '[]'::jsonb))
  from public.products p
  where p.id = p_product and p.company_id = p_company;
$$;

create or replace function public.pos_search(p_company uuid, p_register uuid, p_query text,
                                             p_price_list uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_q      text := trim(coalesce(p_query, ''));
  v_code   text;
  v_loc    uuid;
  v_hit    record;
  v_words  text[];
  v_ids    uuid[];
  v_ubic   jsonb;
  v_codigo jsonb;
begin
  perform app.require_permission(p_company, 'venta.confirmar');
  select location_id into v_loc from public.cash_registers
   where id = p_register and company_id = p_company and not archived;
  if not found then
    perform app.fail('CAJA_INVALIDA');
  end if;
  if v_loc is null then
    perform app.fail('CAJA_SIN_UBICACION');
  end if;
  -- La ubicación de la caja va primero; después el recorrido.
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', name)
                            order by (id = v_loc) desc, pick_order, lower(name)), '[]'::jsonb)
    into v_ubic
    from public.locations where company_id = p_company and is_sellable and not archived;
  if char_length(v_q) not between 2 and 64 then
    return jsonb_build_object('ubicaciones', v_ubic, 'codigo', null, 'no_vendible', false,
                              'productos', '[]'::jsonb);
  end if;

  v_code := app.normalize_barcode(v_q);
  select b.presentation_id, b.variant_id, pr.product_id into v_hit
    from public.barcodes b join public.presentations pr on pr.id = b.presentation_id
   where b.company_id = p_company and b.code = v_code and b.valid_to is null;
  if v_hit.presentation_id is not null then
    if not exists (select 1 from public.products p join public.presentations pr on pr.product_id = p.id
                    where pr.id = v_hit.presentation_id and pr.valid_to is null and pr.sellable
                      and not p.archived and p.sale_condition = 'libre') then
      return jsonb_build_object('ubicaciones', v_ubic, 'codigo', null, 'no_vendible', true,
                                'productos', '[]'::jsonb);
    end if;
    -- Código sin sabor en un producto de un solo sabor: es ese.
    v_codigo := jsonb_build_object('producto_id', v_hit.product_id, 'presentacion_id', v_hit.presentation_id,
      'variante_id', coalesce(v_hit.variant_id, (
        select (array_agg(v.id))[1] from public.product_variants v
         where v.product_id = v_hit.product_id and not v.archived
        having count(*) = 1)));
    return jsonb_build_object('ubicaciones', v_ubic, 'codigo', v_codigo, 'no_vendible', false,
      'productos', jsonb_build_array(app.pos_product_json(p_company, p_price_list, v_hit.product_id)));
  end if;

  -- % y _ escritos por el usuario se buscan tal cual.
  select array_agg('%' || replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') || '%')
    into v_words
    from unnest(regexp_split_to_array(v_q, '\s+')) w where w <> '';
  select array_agg(id) into v_ids from (
    select p.id
      from public.products p
     where p.company_id = p_company and not p.archived and p.sale_condition = 'libre'
       and exists (select 1 from public.presentations pr
                    where pr.product_id = p.id and pr.valid_to is null and pr.sellable)
       and not exists (
         select 1 from unnest(v_words) w
          where not (p.name ilike w or coalesce(p.brand, '') ilike w
                     or exists (select 1 from public.product_variants v
                                 where v.product_id = p.id and not v.archived
                                   and (v.name ilike w or v.sku = upper(v_q)))))
     order by lower(p.name)
     limit 10) x;

  return jsonb_build_object('ubicaciones', v_ubic, 'codigo', null, 'no_vendible', false,
    'productos', coalesce((select jsonb_agg(app.pos_product_json(p_company, p_price_list, i) order by o)
                             from unnest(v_ids) with ordinality as t(i, o)), '[]'::jsonb));
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: forma habitual de escanear un producto (null = preguntar).
-- ---------------------------------------------------------------------
create or replace function public.set_pos_scan_presentation(p_company uuid, p_product uuid,
                                                            p_presentation uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_before uuid;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  select pos_scan_presentation_id into v_before from public.products
   where id = p_product and company_id = p_company and not archived for update;
  if not found then
    perform app.fail('PRODUCTO_INVALIDO');
  end if;
  if p_presentation is not null and not exists (
       select 1 from public.presentations
        where id = p_presentation and product_id = p_product and valid_to is null and sellable) then
    perform app.fail('PRESENTACION_INVALIDA');
  end if;
  update public.products set pos_scan_presentation_id = p_presentation where id = p_product;
  perform app.audit(p_company, 'producto.forma_escaneo', 'products', p_product::text,
                    jsonb_build_object('presentacion', v_before), jsonb_build_object('presentacion', p_presentation));
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------
revoke execute on function app.sellable_location(uuid, uuid) from public, anon, authenticated;
revoke execute on function app.pos_product_json(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.pos_search(uuid, uuid, text, uuid) from public, anon;
revoke execute on function public.set_pos_scan_presentation(uuid, uuid, uuid) from public, anon;
grant execute on function public.pos_search(uuid, uuid, text, uuid) to authenticated;
grant execute on function public.set_pos_scan_presentation(uuid, uuid, uuid) to authenticated;
