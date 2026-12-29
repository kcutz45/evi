-- =====================================================================
-- 59_precio_minimo.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Nadie vende por debajo del costo (antes se podía con una
--            autorización) y sí se puede cobrar más que el precio de lista.
--
-- POR QUÉ EXISTE: Regla del dueño (28-dic-2026), por la prueba con su cliente.
--
-- REGLAS:
--   - El costo es el promedio de lo que sale de verdad (sale_issue_line).
--   - Vale para la línea completa: si el precio de lista quedó bajo el costo,
--     hay que subirlo para poder vender.
--   - Una liquidación o un combo con precio ya autorizados sí pasan.
--   - Lo cobrado de más no es descuento ni compensa el de otra línea.
--   - Entregar un pedido (58) no vuelve a revisar el costo: ya se revisó al tomarlo.
--   - Si se vuelve a correr 34 o 57, hay que correr este otra vez.
--   - Re-ejecutable. No cambia tablas ni ventas existentes.
--
-- DEPENDE DE: 01 a 57 (redefine sale_add_line de 57). No necesita el 58.
-- PROBADO EN: tests/precio_minimo.mjs
-- USADO EN:   services/erp/ventaService.ts (confirm_sale)
-- =====================================================================

create or replace function app.sale_add_line(
  p_company uuid, p_sale uuid, p_line_no integer, l jsonb, p_price_list uuid, p_from uuid, p_to uuid,
  out o_list_total numeric, out o_line_total numeric, out o_manual_discount numeric,
  out o_cost numeric, out o_below_cost boolean)
language plpgsql set search_path = '' as $$
declare
  v_pres    public.presentations%rowtype;
  v_prod    public.products%rowtype;
  v_variant uuid := (l->>'variant_id')::uuid;
  v_lot     uuid := (l->>'lot_id')::uuid;
  v_qty     numeric := (l->>'quantity')::numeric;
  v_price   numeric := round((l->>'unit_price')::numeric, 2);
  v_line    uuid := gen_random_uuid();
  v_promo   text;
  v_role    text;
  v_rx      uuid;
  v_free    boolean;   -- el precio lo puso el combo, no el cajero
  v_scale   numeric;   -- cantidad con que se busca la escala de precio
  v_list_price numeric; -- 59: el de lista, aunque se cobre más
begin
  select * into v_pres from public.presentations
   where id = (l->>'presentation_id')::uuid and company_id = p_company and valid_to is null and sellable;
  if v_pres.id is null then
    perform app.fail('PRESENTACION_INVALIDA', coalesce(l->>'presentation_id', 'null'));
  end if;
  -- NaN e Infinity pasan «<= 0» y harían que la escala tome el precio más bajo.
  if v_qty is null or v_qty <= 0 or v_price is null or v_price < 0
     or v_qty in ('NaN', 'Infinity') or v_price in ('NaN', 'Infinity') then
    perform app.fail('LINEA_INVALIDA', p_line_no::text);
  end if;
  select * into v_prod from public.products where id = v_pres.product_id;
  if not v_pres.is_assorted and v_prod.kind <> 'servicio' and not exists (
       select 1 from public.product_variants
        where id = v_variant and product_id = v_prod.id and not archived) then
    perform app.fail('VARIANTE_INVALIDA', p_line_no::text);
  end if;
  if l->>'combo_role' is not null and l->>'promotion_id' is null then
    perform app.fail('COMBO_PAPEL_INVALIDO', p_line_no::text);
  end if;
  if l->>'promotion_id' is not null then
    if exists (select 1 from public.promotions where id = (l->>'promotion_id')::uuid and kind = 'combo') then
      v_role  := coalesce(l->>'combo_role', 'paga');
      v_promo := 'combo_' || app.check_combo_line(p_company, (l->>'promotion_id')::uuid, v_prod.id,
                                                  v_variant, v_pres.id, v_role);
      if v_role = 'regalo' and v_price <> 0 then
        perform app.fail('COMBO_REGALO_CON_PRECIO', p_line_no::text);
      end if;
    else
      v_promo := app.check_promotion(p_company, (l->>'promotion_id')::uuid, v_prod.id, v_variant, v_pres.id, v_lot);
    end if;
  end if;
  if v_prod.sale_condition = 'receta' then
    v_rx := app.sale_prescription(p_company, l->'prescription');
  end if;

  -- La escala se mide con todo lo que lleva la venta de esta presentación (todos los
  -- sabores), como la pantalla. scale_qty lo pone sale_line_ready; nunca baja de la línea.
  v_scale := greatest(v_qty, coalesce((l->>'scale_qty')::numeric, v_qty));
  -- 57: una unidad sumada al pedido no paga más que en su fardo o caja (least ignora null).
  o_list_total := round(least(app.list_price(p_company, p_price_list, v_pres.id, v_variant, v_scale),
                              (l->>'pack_price')::numeric) * v_qty, 2);
  o_line_total := round(v_price * v_qty, 2);
  v_list_price := round(o_list_total / v_qty, 2);
  if o_line_total > o_list_total then
    -- 59: más caro que la lista se puede; en una promoción o combo, no.
    if l->>'promotion_id' is not null then
      perform app.fail('PRECIO_MAYOR_A_LISTA', p_line_no::text);
    end if;
    -- No es descuento ni compensa el de otra línea. En list_price queda el de lista.
    o_list_total := o_line_total;
  end if;
  -- Las pagadas de un combo regalo son venta normal: su descuento sí es manual.
  v_free := v_promo = 'combo_precio' or v_role = 'regalo';
  o_manual_discount := case when v_promo is null or (v_promo = 'combo_regalo' and not v_free)
                            then o_list_total - o_line_total else 0 end;

  insert into public.sale_lines (id, sale_id, line_no, presentation_id, variant_id, lot_id, description,
                                 quantity, factor, list_price, unit_price, discount, line_total,
                                 promotion_id, combo_role, scanned_code, entry_mode, prescription_id)
  values (v_line, p_sale, p_line_no, v_pres.id, v_variant, v_lot, v_prod.name || ' · ' || v_pres.name,
          v_qty, v_pres.factor, v_list_price, v_price, o_list_total - o_line_total,
          o_line_total, (l->>'promotion_id')::uuid, v_role, l->>'scanned_code',
          coalesce(l->>'entry_mode', 'manual'), v_rx);

  o_cost := app.sale_issue_line(p_company, p_sale, v_line, v_pres, v_prod, v_variant, v_lot,
                                v_qty * v_pres.factor, l->'components', p_from, p_to);
  update public.sale_lines set unit_cost = round(o_cost / (v_qty * v_pres.factor), 4) where id = v_line;
  -- 59: nadie vende bajo el costo, tampoco el Dueño ni con autorización. Solo
  -- pasan la liquidación y el combo, que se autorizan al crearlos.
  o_below_cost := v_promo is distinct from 'liquidacion' and not coalesce(v_free, false)
                  and o_line_total < round(o_cost, 2);
  if o_below_cost then
    perform app.fail('VENTA_BAJO_COSTO', v_prod.name);
  end if;
end;
$$;

revoke all on function app.sale_add_line(uuid, uuid, integer, jsonb, uuid, uuid, uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';
