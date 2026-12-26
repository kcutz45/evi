-- =====================================================================
-- 51_quitar_presentacion.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: remove_presentation: quita una presentación (Caja de 12…)
--            del producto, junto con sus códigos y precios vigentes.
--
-- POR QUÉ EXISTE: El dueño (26-dic-2026) necesita eliminar presentaciones
--            que ya no maneja.
--
-- REGLAS:
--   - No se borra la fila: se cierra su vigencia (valid_to). Las ventas y
--     compras anteriores la siguen mostrando.
--   - La existencia no cambia: siempre está en la unidad base.
--   - No se quita la unidad base ni la última presentación, ni una que
--     esté en un combo sin terminar o en un pedido por recibir.
--
-- DEPENDE DE: 02, 04, 06, 09 (fail, audit, require_permission), 32, 33.
-- USADO EN:   src/services/erp/presentacionService.ts
-- Se puede correr más de una vez.
-- =====================================================================

create or replace function public.remove_presentation(p_company uuid, p_presentation uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_row    public.presentations%rowtype;
  v_ahora  timestamptz;
  v_en_uso text;
begin
  perform app.require_permission(p_company, 'catalogo.editar');
  select * into v_row from public.presentations
   where id = p_presentation and company_id = p_company and valid_to is null;
  if v_row.id is null then
    perform app.fail('PRESENTACION_INVALIDA');
  end if;
  -- De una en una por producto: dos a la vez no lo dejan sin ninguna.
  perform 1 from public.products where id = v_row.product_id for update;
  if not exists (select 1 from public.presentations where id = v_row.id and valid_to is null) then
    perform app.fail('PRESENTACION_INVALIDA');
  end if;

  if not exists (select 1 from public.presentations
                  where product_id = v_row.product_id and id <> v_row.id and valid_to is null
                    and (v_row.factor <> 1 or factor = 1)) then
    perform app.fail('PRESENTACION_BASE');
  end if;

  select p.name into v_en_uso
    from public.promotion_items i join public.promotions p on p.id = i.promotion_id
   where i.presentation_id = v_row.id and p.company_id = p_company
     and p.status not in ('terminada', 'anulada')
   limit 1;
  if v_en_uso is not null then
    perform app.fail('PRESENTACION_EN_COMBO', v_en_uso);
  end if;

  select coalesce(o.number, 'en borrador') into v_en_uso
    from public.purchase_order_lines l join public.purchase_orders o on o.id = l.order_id
   where l.presentation_id = v_row.id and o.company_id = p_company
     and o.status in ('borrador', 'confirmada', 'recibida_parcial') and l.qty_received < l.quantity
   limit 1;
  if v_en_uso is not null then
    perform app.fail('PRESENTACION_EN_PEDIDO', v_en_uso);
  end if;

  v_ahora := clock_timestamp();
  update public.barcodes set valid_to = v_ahora where presentation_id = v_row.id and valid_to is null;
  update public.prices set valid_to = v_ahora where presentation_id = v_row.id and valid_to is null;
  update public.products set pos_scan_presentation_id = null
   where id = v_row.product_id and pos_scan_presentation_id = v_row.id;
  update public.presentations set valid_to = v_ahora where id = v_row.id;
  perform app.audit(p_company, 'presentacion.quitar', 'presentations', v_row.id::text,
                    jsonb_build_object('product_id', v_row.product_id, 'name', v_row.name, 'factor', v_row.factor), null);
end;
$$;

revoke execute on function public.remove_presentation(uuid, uuid) from public, anon;
grant execute on function public.remove_presentation(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
