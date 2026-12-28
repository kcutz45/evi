-- =====================================================================
-- 57_unidades_sueltas.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Cobrar bien las unidades sueltas cuando la venta ya lleva un
--            fardo o caja del mismo producto. Cada línea de unidad puede decir
--            "unit_mode":
--              «pedido»  se suma al pedido: paga como mucho lo que sale la
--                        unidad dentro del fardo (Q88.00 / 6 = Q14.67).
--              «aparte»  consumo: precio normal de unidad, con su propia
--                        cantidad; no suma a la escala de las demás.
--            Sin "unit_mode" todo queda como hoy.
--
-- POR QUÉ EXISTE: Regla del dueño (28-dic-2026). Si la base no la conoce, el
--            precio del fardo se ve como descuento a mano y pide autorización.
--
-- REGLAS:
--   - El precio del fardo lo calcula el servidor con los fardos de ESTA venta;
--     pedir «pedido» sin llevar fardo no rebaja nada.
--   - Los fardos y unidades de un combo no cuentan.
--   - Con varios empaques, el que le salga mejor por unidad.
--   - Va ANTES de 58_pedidos_por_recaudar.sql, que usa sale_line_ready.
--   - Si se vuelve a correr 34, 38 o 54, hay que correr este otra vez.
--   - Re-ejecutable. No cambia tablas ni ventas existentes.
--
-- DEPENDE DE: 01 a 56 (redefine sale_add_line de 34 y confirm_sale de 54).
-- PROBADO EN: tests/unidades_sueltas.mjs, tests/precio_cliente.mjs
-- USADO EN:   services/erp/ventaService.ts
-- =====================================================================

-- Con cuánto se busca la escala de una línea sin promoción. Lo que va aparte
-- cuenta solo; lo demás no lo cuenta.
drop function if exists app.sale_scale_qty(uuid, uuid, jsonb);
create or replace function app.sale_scale_qty(p_company uuid, p_presentation uuid, p_lines jsonb, p_mode text)
returns numeric language sql stable set search_path = '' as $$
  select case when max(yo.factor) = 1
              then sum((x.value->>'quantity')::numeric * pr.factor)
                     filter (where (coalesce(x.value->>'unit_mode', '') = 'aparte') = (coalesce(p_mode, '') = 'aparte'))
              else sum((x.value->>'quantity')::numeric) filter (where pr.id = p_presentation) end
    from jsonb_array_elements(p_lines) x
    join public.presentations pr on pr.id = (x.value->>'presentation_id')::uuid and pr.company_id = p_company
    join public.presentations yo on yo.id = p_presentation and yo.product_id = pr.product_id
   where x.value->>'promotion_id' is null;
$$;

-- A cuánto sale la unidad dentro de los fardos o cajas que lleva esta venta.
-- null = no lleva ninguno. Mismo redondeo que lib/preciosMadre.ts.
create or replace function app.sale_pack_price(p_company uuid, p_price_list uuid, p_presentation uuid,
                                               p_variant uuid, p_lines jsonb)
returns numeric language sql stable set search_path = '' as $$
  select min(nullif(round(round(app.list_price(p_company, p_price_list, e.id,
                                               case when e.is_assorted then null else p_variant end, e.qty), 2)
                          / e.factor, 2), 0))
    from (select pr.id, pr.factor, pr.is_assorted, sum((x.value->>'quantity')::numeric) qty
            from jsonb_array_elements(p_lines) x
            join public.presentations pr on pr.id = (x.value->>'presentation_id')::uuid and pr.company_id = p_company
            join public.presentations yo on yo.id = p_presentation and yo.product_id = pr.product_id
           where x.value->>'promotion_id' is null and pr.factor > 1
           group by pr.id, pr.factor, pr.is_assorted) e;
$$;

-- La línea lista para sale_add_line: la escala y el precio del fardo los pone el
-- servidor; lo que mande la pantalla en esas llaves se descarta.
create or replace function app.sale_line_ready(p_company uuid, p_price_list uuid, l jsonb, p_lines jsonb, p_line_no integer)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_pres uuid := (l->>'presentation_id')::uuid;
  v_mode text := l->>'unit_mode';
begin
  l := l - 'scale_qty' - 'pack_price';
  if v_mode is not null and (v_mode not in ('pedido', 'aparte') or l->>'promotion_id' is not null
       or not exists (select 1 from public.presentations where id = v_pres and company_id = p_company and factor = 1)) then
    perform app.fail('LINEA_INVALIDA', p_line_no::text);
  end if;
  if l->>'promotion_id' is not null then
    return l;
  end if;
  l := l || jsonb_build_object('scale_qty', app.sale_scale_qty(p_company, v_pres, p_lines, v_mode));
  if v_mode = 'pedido' then
    l := l || jsonb_build_object('pack_price',
      app.sale_pack_price(p_company, p_price_list, v_pres, (l->>'variant_id')::uuid, p_lines));
  end if;
  return l;
end;
$$;

-- ---------------------------------------------------------------------
-- Línea de venta (34). Lo nuevo va marcado «57».
-- ---------------------------------------------------------------------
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
  if o_line_total > o_list_total then
    perform app.fail('PRECIO_MAYOR_A_LISTA', p_line_no::text);
  end if;
  -- Las pagadas de un combo regalo son venta normal: su descuento sí es manual.
  v_free := v_promo = 'combo_precio' or v_role = 'regalo';
  o_manual_discount := case when v_promo is null or (v_promo = 'combo_regalo' and not v_free)
                            then o_list_total - o_line_total else 0 end;

  insert into public.sale_lines (id, sale_id, line_no, presentation_id, variant_id, lot_id, description,
                                 quantity, factor, list_price, unit_price, discount, line_total,
                                 promotion_id, combo_role, scanned_code, entry_mode, prescription_id)
  values (v_line, p_sale, p_line_no, v_pres.id, v_variant, v_lot, v_prod.name || ' · ' || v_pres.name,
          v_qty, v_pres.factor, round(o_list_total / v_qty, 2), v_price, o_list_total - o_line_total,
          o_line_total, (l->>'promotion_id')::uuid, v_role, l->>'scanned_code',
          coalesce(l->>'entry_mode', 'manual'), v_rx);

  o_cost := app.sale_issue_line(p_company, p_sale, v_line, v_pres, v_prod, v_variant, v_lot,
                                v_qty * v_pres.factor, l->'components', p_from, p_to);
  update public.sale_lines set unit_cost = round(o_cost / (v_qty * v_pres.factor), 4) where id = v_line;
  -- Bajo costo solo con liquidación o combo autorizados, o aprobación del Dueño (LQ04).
  o_below_cost := v_promo is distinct from 'liquidacion' and not coalesce(v_free, false)
                  and o_line_total < round(o_cost, 2);
end;
$$;

-- ---------------------------------------------------------------------
-- Venta (54). Lo nuevo va marcado «57».
-- ---------------------------------------------------------------------
create or replace function public.confirm_sale(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_sale     uuid := gen_random_uuid();
  v_core     jsonb := p_payload - 'approvals';
  v_ses      public.cash_sessions%rowtype;
  v_cust     public.customers%rowtype;
  v_loc      uuid;
  v_list_id  uuid;
  r          record;
  l          jsonb;
  i          integer := 0;
  v_list     numeric := 0;
  v_total    numeric := 0;
  v_manual   numeric := 0;
  v_cost     numeric := 0;
  v_below    boolean := false;
  v_paying   numeric;
  v_debt     numeric;
  v_paid     numeric;
begin
  perform app.require_permission(p_company, 'venta.confirmar');
  v_existing := app.idem_begin(p_company, p_key, 'sale', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  perform app.assert_period_open(p_company, app.gt_today());
  if jsonb_array_length(coalesce(p_payload->'lines', '[]'::jsonb)) = 0 then
    perform app.fail('VENTA_VACIA');
  end if;
  v_ses  := app.open_session(p_company, (p_payload->>'cash_session_id')::uuid);
  v_cust := app.sale_customer(p_company, (p_payload->>'customer_id')::uuid);
  v_loc  := coalesce((p_payload->>'location_id')::uuid,
                     (select location_id from public.cash_registers where id = v_ses.register_id));
  -- Solo tienda, camión u otra ubicación marcada "se vende desde aquí".
  if not exists (select 1 from public.locations
                  where id = v_loc and company_id = p_company and is_sellable and not archived) then
    perform app.fail('UBICACION_NO_VENDIBLE');
  end if;
  -- 54: la lista es la del cliente. La pantalla no puede pedir otra (sería cobrar
  -- Mayorista a cualquiera); si la del cliente cambió a media venta, se avisa.
  v_list_id := v_cust.price_list_id;
  -- null y la lista principal son lo mismo: Público.
  if exists (select 1 from public.price_lists pub
              where pub.company_id = p_company and pub.is_default
                and coalesce((p_payload->>'price_list_id')::uuid, pub.id) <> coalesce(v_list_id, pub.id)) then
    perform app.fail('LISTA_NO_AUTORIZADA');
  end if;

  insert into public.sales (id, company_id, customer_id, customer_nit, customer_name, price_list_id,
                            cash_session_id, location_id, idempotency_key, request_hash)
  values (v_sale, p_company, v_cust.id, v_cust.nit, v_cust.name, v_list_id, v_ses.id, v_loc,
          p_key, app.payload_hash(p_payload));

  for l in select value from jsonb_array_elements(p_payload->'lines') loop
    i := i + 1;
    -- Escala por madre: «6 docenas de Nachbx + 6 de Chich BBQ» cobra la escala de 12.
    -- Lo calcula el servidor (lo que mande la pantalla en scale_qty se reemplaza).
    -- Las líneas con promoción o combo se cobran aparte, con su propia cantidad.
    if jsonb_typeof(l) <> 'object' then
      perform app.fail('LINEA_INVALIDA', i::text);
    end if;
    l := app.sale_line_ready(p_company, v_list_id, l, p_payload->'lines', i);   -- 57
    select * into r from app.sale_add_line(p_company, v_sale, i, l, v_list_id, v_loc,
                                           app.system_location(p_company, 'clientes'));
    v_list := v_list + r.o_list_total;
    v_total := v_total + r.o_line_total;
    v_manual := v_manual + r.o_manual_discount;
    v_cost := v_cost + r.o_cost;
    v_below := v_below or r.o_below_cost;
  end loop;

  if p_payload ? 'expected_total' and (p_payload->>'expected_total')::numeric <> v_total then
    perform app.fail('TOTAL_NO_COINCIDE', 'la pantalla dice ' || (p_payload->>'expected_total') || ', el servidor ' || v_total);
  end if;

  -- Crédito (D01-D03): con nombre, sin bloqueo y dentro del límite.
  v_paying := coalesce((select sum(round((x->>'amount')::numeric, 2))
                          from jsonb_array_elements(coalesce(p_payload->'payments', '[]'::jsonb)) x), 0);
  v_debt := v_total - v_paying;
  if v_debt > 0 and not coalesce((p_payload->>'is_credit')::boolean, false) then
    perform app.fail('PAGO_INCOMPLETO', 'faltan ' || v_debt);
  end if;
  -- 38: se fía a clientes con nombre aunque no tengan NIT, nunca al
  -- «Consumidor final» genérico.
  if v_debt > 0 and app.is_generic_customer(p_company, v_cust.id) then
    perform app.fail('CREDITO_SIN_CLIENTE', 'elegí al cliente por su nombre');
  end if;
  -- 38: se fía solo a quien el Dueño le puso límite y no está bloqueado; es
  -- un no firme (no se puede autorizar). Pasarse del límite sí se autoriza.
  if v_debt > 0 and (v_cust.credit_limit <= 0 or v_cust.credit_blocked) then
    perform app.fail('SIN_CREDITO', 'el Dueño le pone límite en Clientes');
  end if;

  perform app.sale_check_approvals(p_company, p_key, v_core, p_payload->'approvals', v_list, v_manual, v_below,
    v_debt > 0 and app.customer_balance(p_company, v_cust.id) + v_debt > v_cust.credit_limit,
    v_debt);

  v_paid := app.sale_post(p_company, v_sale, v_ses, v_cust.id, p_payload->'payments', v_total, v_cost);

  update public.sales
     set status = 'confirmada', number = app.next_number(p_company, 'V'),
         subtotal = v_list, discount = v_list - v_total, total = v_total, cost_total = round(v_cost, 2),
         amount_paid = v_paid,
         payment_status = case when v_paid = v_total then 'pagada' when v_paid = 0 then 'pendiente' else 'parcial' end,
         fiscal_status = 'pendiente',
         is_credit = v_debt > 0,
         due_date = case when v_debt > 0 then coalesce((p_payload->>'due_date')::date,
                                                       app.gt_today() + v_cust.credit_days) end,
         approval_id = coalesce((p_payload->'approvals'->>'descuento')::uuid,
                                (p_payload->'approvals'->>'bajo_costo')::uuid),
         confirmed_by = auth.uid(), confirmed_at = now()
   where id = v_sale;

  perform app.idem_finish(p_company, p_key, v_sale);
  perform app.audit(p_company, 'venta.confirmar', 'sales', v_sale::text, null,
                    jsonb_build_object('total', v_total, 'costo', round(v_cost, 2)));
  return v_sale;
end;
$$;

revoke all on function app.sale_scale_qty(uuid, uuid, jsonb, text) from public, anon, authenticated;
revoke all on function app.sale_pack_price(uuid, uuid, uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function app.sale_line_ready(uuid, uuid, jsonb, jsonb, integer) from public, anon, authenticated;
revoke all on function app.sale_add_line(uuid, uuid, integer, jsonb, uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.confirm_sale(uuid, uuid, jsonb) from public, anon;
grant execute on function public.confirm_sale(uuid, uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
