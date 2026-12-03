-- =====================================================================
-- 18_rpc_codigos_etiquetas.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Códigos de barras después de crear el producto (agregar el
--            del fabricante, generar uno interno, quitar uno equivocado)
--            y registrar las etiquetas que se imprimen.
--
-- POR QUÉ EXISTE: §4.17 de docs/ERP_ESTUDIO.md: lo que no trae código
--            (granel, fraccionados, calzado local) recibe un código
--            interno y se le imprime etiqueta Code 128 con nombre y
--            precio. Fase 2b de docs/ERP_APP.md.
--
-- REGLAS:
--   - Un código vigente apunta a una sola presentación (P03, BC05).
--   - El código interno es "EV" + número de la empresa (EV000001): no
--     empieza con 2, que queda para las básculas (BC10).
--   - Quitar un código no lo borra: se cierra con fecha (las ventas
--     viejas lo siguen mostrando).
--   - Solo caracteres que Code 128 puede imprimir (ASCII visible).
--
-- DEPENDE DE: 01 a 17.
-- USADO EN:   services/erp/codigoService.ts
-- =====================================================================

-- p_code vacío o null = generar un código interno.
create or replace function public.add_barcode(p_company uuid, p_presentation uuid, p_code text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_variant  uuid;
  v_code     text := nullif(app.normalize_barcode(coalesce(p_code, '')), '');
  v_internal boolean := v_code is null;
  v_owner    uuid;
  v_name     text;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  select v.id into v_variant
    from public.presentations pr
    join public.product_variants v on v.product_id = pr.product_id
   where pr.id = p_presentation and pr.company_id = p_company and pr.valid_to is null
   order by v.created_at limit 1;
  if v_variant is null then
    perform app.fail('PRESENTACION_INVALIDA');
  end if;

  if v_internal then
    loop
      v_code := replace(app.next_number(p_company, 'EV'), '-', '');
      exit when not exists (select 1 from public.barcodes
                             where company_id = p_company and code = v_code and valid_to is null);
    end loop;
  elsif char_length(v_code) not between 4 and 64 or v_code !~ '^[ -~]+$' then
    perform app.fail('CODIGO_INVALIDO');
  end if;

  select b.presentation_id, p.name into v_owner, v_name
    from public.barcodes b
    join public.presentations pr on pr.id = b.presentation_id
    join public.products p on p.id = pr.product_id
   where b.company_id = p_company and b.code = v_code and b.valid_to is null;
  if v_owner = p_presentation then
    return v_code;
  elsif v_owner is not null then
    perform app.fail('CODIGO_EN_USO', v_name);
  end if;

  insert into public.barcodes (company_id, code, presentation_id, variant_id, is_internal)
  values (p_company, v_code, p_presentation, v_variant, v_internal);
  perform app.audit(p_company, 'codigo.agregar', 'presentations', p_presentation::text, null,
                    jsonb_build_object('code', v_code, 'internal', v_internal));
  return v_code;
end;
$$;

create or replace function public.remove_barcode(p_company uuid, p_barcode uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_row public.barcodes%rowtype;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  select * into v_row from public.barcodes where id = p_barcode and company_id = p_company and valid_to is null;
  if v_row.id is null then
    perform app.fail('CODIGO_INVALIDO');
  end if;
  update public.barcodes set valid_to = clock_timestamp() where id = p_barcode;
  perform app.audit(p_company, 'codigo.quitar', 'presentations', v_row.presentation_id::text,
                    jsonb_build_object('code', v_row.code), null);
end;
$$;

-- Payload: [{ barcode_id, quantity }]. Se llama al mandar a imprimir.
create or replace function public.record_labels(p_company uuid, p_items jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_total integer;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    perform app.fail('SIN_ETIQUETAS');
  end if;
  if exists (select 1 from jsonb_array_elements(p_items) i
              where coalesce((i->>'quantity')::integer, 0) not between 1 and 500
                 or not exists (select 1 from public.barcodes b
                                 where b.id = (i->>'barcode_id')::uuid and b.company_id = p_company
                                   and b.valid_to is null)) then
    perform app.fail('ETIQUETAS_INVALIDAS');
  end if;
  insert into public.labels (company_id, barcode_id, quantity)
  select p_company, (i->>'barcode_id')::uuid, (i->>'quantity')::integer from jsonb_array_elements(p_items) i;
  select sum((i->>'quantity')::integer) into v_total from jsonb_array_elements(p_items) i;
  return v_total;
end;
$$;

revoke execute on function public.add_barcode(uuid, uuid, text) from public, anon;
revoke execute on function public.remove_barcode(uuid, uuid) from public, anon;
revoke execute on function public.record_labels(uuid, jsonb) from public, anon;
grant execute on function public.add_barcode(uuid, uuid, text) to authenticated;
grant execute on function public.remove_barcode(uuid, uuid) to authenticated;
grant execute on function public.record_labels(uuid, jsonb) to authenticated;

-- Que la API (PostgREST) vea las funciones nuevas sin esperar.
notify pgrst, 'reload schema';
