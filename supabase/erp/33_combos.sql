-- =====================================================================
-- 33_combos.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Combos en el punto de venta, de dos formas:
--   regalo  «Combo Tortrix»: el cliente arma N presentaciones pagadas
--           (a precio normal) y se lleva M de regalo (Q0). Los regalos
--           salen de un cupo contado (las docenas que bonificó la
--           empresa): cuando se acaba, el combo deja de ofrecerse.
--   precio  «3 por Q25»: N presentaciones por un precio fijo, con tope
--           total y por venta. Sirve para liquidar aunque sea a pérdida.
--
-- POR QUÉ EXISTE: docs/ERP_PUNTO_VENTA_ESTUDIO.md §15. Antes un regalo a
--           Q0 pedía aprobación de «bajo costo» y nada contaba el cupo.
--
-- REGLAS:
--   - Un combo es una promoción kind = 'combo' con combo_mode.
--   - promotion_items: cada renglón es una presentación (y, si se quiere,
--     un solo sabor) con su papel: 'paga' o 'regalo'. Puede mezclar
--     productos y empresas proveedoras.
--   - buy_qty y gift_qty se cuentan en presentaciones (docenas), no en
--     unidades base.
--   - Línea de venta: promotion_id + combo_role ('paga' | 'regalo').
--     Las pagadas del combo regalo van a precio de lista (un descuento
--     manual en ellas sigue pidiendo aprobación). El regalo va a Q0.
--   - Al confirmar la venta se revisa el combo completo (cuántos combos,
--     cupo de regalos, topes) y se descuenta el cupo. Al anular, vuelve.
--   - Crear y cambiar combos: permiso promociones.editar. Activarlos y
--     sumar regalos al cupo: solo el Dueño (es vender a pérdida o regalar).
--   - Devolución después del cierre de turno: el cupo NO vuelve (solo al
--     anular con void_sale). El regalo ya se entregó.
--   - combo_save_items borra y vuelve a escribir los productos del combo
--     (solo en borrador o pausado, dentro de la RPC).
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 32.
-- USADO EN:   services/erp/comboService.ts, services/erp/ventaService.ts
-- =====================================================================

-- ---------------------------------------------------------------------
-- Columnas nuevas
-- ---------------------------------------------------------------------
alter table public.promotions add column if not exists combo_mode text
  check (combo_mode in ('regalo', 'precio'));
alter table public.promotions add column if not exists gift_qty smallint check (gift_qty > 0);
-- Regalos que quedan (en presentaciones). Baja al vender, sube al anular o al recibir más.
alter table public.promotions add column if not exists gift_stock numeric(14,3) check (gift_stock >= 0);

-- Combos del diseño viejo (sin modo) no se pueden vender: quedan anulados.
update public.promotions set status = 'anulada'
 where kind = 'combo' and combo_mode is null and status <> 'anulada';

alter table public.promotions drop constraint if exists promotions_combo;
alter table public.promotions add constraint promotions_combo check (
  (kind = 'combo') = (combo_mode is not null)
  and (combo_mode is distinct from 'regalo' or (buy_qty is not null and gift_qty is not null and gift_stock is not null))
  and (combo_mode is distinct from 'precio' or (buy_qty is not null and value > 0))) not valid;

alter table public.promotion_items add column if not exists role text not null default 'paga'
  check (role in ('paga', 'regalo'));

alter table public.sale_lines add column if not exists combo_role text
  check (combo_role in ('paga', 'regalo'));
alter table public.sale_lines drop constraint if exists sale_lines_combo_role;
alter table public.sale_lines add constraint sale_lines_combo_role
  check (combo_role is null or promotion_id is not null) not valid;

-- Los combos solo se crean y cambian por RPC (save_combo, set_combo_status, adjust_combo_gifts):
-- el insert directo (12_seguridad.sql) queda para las demás promociones.
drop policy if exists promotions_insert on public.promotions;
create policy promotions_insert on public.promotions for insert to authenticated
  with check (app.has_permission(company_id, 'promociones.editar') and status = 'borrador' and approval_id is null
              and kind <> 'combo' and combo_mode is null and gift_qty is null and gift_stock is null);
drop policy if exists promotion_items_insert on public.promotion_items;
create policy promotion_items_insert on public.promotion_items for insert to authenticated
  with check (role = 'paga' and exists (
    select 1 from public.promotions p where p.id = promotion_id and p.status = 'borrador' and p.kind <> 'combo'
       and app.has_permission(p.company_id, 'promociones.editar')));

-- Activar un combo es decidir vender a pérdida o regalar: solo el Dueño, por cualquier camino
-- (set_combo_status o la vieja activate_promotion).
create or replace function app.promotions_combo_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.kind = 'combo' and new.status = 'activa' and old.status is distinct from 'activa' then
    if new.combo_mode is null then
      perform app.fail('COMBO_INVALIDO');
    end if;
    perform app.require_owner();
  end if;
  return new;
end;
$$;

drop trigger if exists promotions_combo_guard on public.promotions;
create trigger promotions_combo_guard before update of status on public.promotions
  for each row execute function app.promotions_combo_guard();

-- ---------------------------------------------------------------------
-- Ayudante: el combo está activo hoy y esta línea cabe en su papel.
-- ---------------------------------------------------------------------
create or replace function app.check_combo_line(p_company uuid, p_promotion uuid, p_product uuid,
                                                p_variant uuid, p_presentation uuid, p_role text)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_mode text;
begin
  select pr.combo_mode into v_mode
    from public.promotions pr
   where pr.id = p_promotion and pr.company_id = p_company and pr.kind = 'combo' and pr.status = 'activa'
     and now() >= pr.starts_at and now() < pr.ends_at
     and (pr.weekdays is null
          or extract(isodow from now() at time zone 'America/Guatemala')::smallint = any (pr.weekdays));
  if v_mode is null then
    perform app.fail('COMBO_NO_ACTIVO', p_promotion::text);
  end if;
  if p_role is null or p_role not in ('paga', 'regalo') or (v_mode = 'precio' and p_role = 'regalo') then
    perform app.fail('COMBO_PAPEL_INVALIDO', coalesce(p_role, 'null'));
  end if;
  if not exists (select 1 from public.promotion_items i
                  where i.promotion_id = p_promotion and i.role = p_role
                    and i.presentation_id = p_presentation
                    and (i.variant_id is null or i.variant_id = p_variant)) then
    perform app.fail('COMBO_NO_INCLUYE', p_role);
  end if;
  return v_mode;
end;
$$;

-- ---------------------------------------------------------------------
-- Inserta una línea (reemplaza la de 10_rpc_ventas_caja). Igual que
-- antes, más los combos: regalo a Q0 y combo de precio no cuentan como
-- descuento manual ni como venta bajo costo (el combo lo activó el
-- Dueño).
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
begin
  select * into v_pres from public.presentations
   where id = (l->>'presentation_id')::uuid and company_id = p_company and valid_to is null and sellable;
  if v_pres.id is null then
    perform app.fail('PRESENTACION_INVALIDA', coalesce(l->>'presentation_id', 'null'));
  end if;
  if v_qty is null or v_qty <= 0 or v_price is null or v_price < 0 then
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

  o_list_total := round(app.list_price(p_company, p_price_list, v_pres.id, v_variant, v_qty) * v_qty, 2);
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
-- Al confirmar: cada combo de la venta debe venir completo y dentro de
-- sus topes; se descuenta el cupo y se anota el uso. Al anular: vuelve
-- el cupo. Corre dentro de confirm_sale / void_sale (misma transacción).
-- ---------------------------------------------------------------------
create or replace function app.sale_combos_confirm(p_sale public.sales)
returns void language plpgsql set search_path = '' as $$
declare
  r       record;
  v_promo public.promotions%rowtype;
  v_n     numeric;
  v_used  numeric;
begin
  for r in
    select sl.promotion_id,
           coalesce(sum(sl.quantity) filter (where sl.combo_role = 'paga'), 0) as paga,
           coalesce(sum(sl.quantity) filter (where sl.combo_role = 'regalo'), 0) as regalo,
           sum(sl.line_total) as total, sum(sl.discount) as descuento
      from public.sale_lines sl
     where sl.sale_id = p_sale.id and sl.combo_role is not null
     group by sl.promotion_id order by sl.promotion_id
  loop
    select * into v_promo from public.promotions where id = r.promotion_id for update;
    v_n := r.paga / v_promo.buy_qty;
    if v_n < 1 or v_n <> trunc(v_n) then
      perform app.fail('COMBO_INCOMPLETO', v_promo.name);
    end if;
    if v_promo.max_per_sale is not null and v_n > v_promo.max_per_sale then
      perform app.fail('COMBO_TOPE_VENTA', v_promo.name);
    end if;
    if v_promo.combo_mode = 'regalo' then
      if r.regalo <> v_n * v_promo.gift_qty then
        perform app.fail('COMBO_INCOMPLETO', v_promo.name);
      end if;
      if r.regalo > v_promo.gift_stock then
        perform app.fail('COMBO_SIN_REGALOS', v_promo.name);
      end if;
      update public.promotions set gift_stock = gift_stock - r.regalo where id = v_promo.id;
    else
      if r.total <> v_n * v_promo.value then
        perform app.fail('COMBO_PRECIO_DISTINTO', v_promo.name);
      end if;
    end if;
    -- Tope total de combos (los dos modos), sin contar ventas anuladas.
    if v_promo.max_uses is not null then
      select coalesce(sum(u.quantity), 0) into v_used
        from public.promotion_usage u join public.sales s on s.id = u.sale_id
       where u.promotion_id = v_promo.id and s.status <> 'anulada';
      if v_used + v_n > v_promo.max_uses then
        perform app.fail('COMBO_AGOTADO', v_promo.name);
      end if;
    end if;
    insert into public.promotion_usage (company_id, promotion_id, sale_id, customer_id, quantity, discount)
    values (p_sale.company_id, v_promo.id, p_sale.id, p_sale.customer_id, v_n, r.descuento);
  end loop;
end;
$$;

create or replace function app.sales_combos_trigger()
returns trigger language plpgsql set search_path = '' as $$
declare
  x record;
begin
  if new.status = 'confirmada' and old.status is distinct from 'confirmada' then
    perform app.sale_combos_confirm(new);
  elsif new.status = 'anulada' and old.status = 'confirmada' then
    -- Vuelven los regalos al cupo (el uso queda, pero ya no cuenta: la venta está anulada).
    -- Uno por uno y en orden de id, como al confirmar, para no cruzar bloqueos.
    for x in select promotion_id, sum(quantity) as regalo from public.sale_lines
              where sale_id = new.id and combo_role = 'regalo' group by promotion_id order by promotion_id loop
      perform 1 from public.promotions where id = x.promotion_id for update;
      update public.promotions set gift_stock = gift_stock + x.regalo
       where id = x.promotion_id and combo_mode = 'regalo';
    end loop;
  end if;
  return null;
end;
$$;

drop trigger if exists sales_combos on public.sales;
create trigger sales_combos after update of status on public.sales
  for each row execute function app.sales_combos_trigger();

-- ---------------------------------------------------------------------
-- RPC: crear o cambiar un combo (borrador o pausado).
-- p_payload = {"name", "mode": "regalo"|"precio", "buy_qty", "gift_qty"?,
--   "price"?, "gift_stock"?, "max_uses"?, "max_per_sale"?, "ends_at"?,
--   "items": [{"presentation_id", "variant_id"?, "role"}]}
-- ---------------------------------------------------------------------
create or replace function app.combo_save_items(p_company uuid, p_promotion uuid, p_mode text, p_items jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  it jsonb;
begin
  delete from public.promotion_items where promotion_id = p_promotion;
  for it in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    if coalesce(it->>'role', '') not in ('paga', 'regalo') or (p_mode = 'precio' and it->>'role' = 'regalo') then
      perform app.fail('COMBO_PAPEL_INVALIDO', coalesce(it->>'role', 'null'));
    end if;
    if not exists (select 1 from public.presentations pr join public.products p on p.id = pr.product_id
                    where pr.id = (it->>'presentation_id')::uuid and pr.company_id = p_company
                      and pr.valid_to is null and pr.sellable and not p.archived and p.sale_condition = 'libre')
       or (it->>'variant_id' is not null and not exists (
             select 1 from public.product_variants v join public.presentations pr on pr.product_id = v.product_id
              where v.id = (it->>'variant_id')::uuid and pr.id = (it->>'presentation_id')::uuid and not v.archived)) then
      perform app.fail('COMBO_PRODUCTO_INVALIDO', coalesce(it->>'presentation_id', 'null'));
    end if;
    insert into public.promotion_items (promotion_id, presentation_id, variant_id, role)
    values (p_promotion, (it->>'presentation_id')::uuid, (it->>'variant_id')::uuid, it->>'role');
  end loop;
  if not exists (select 1 from public.promotion_items where promotion_id = p_promotion and role = 'paga')
     or (p_mode = 'regalo' and not exists (
           select 1 from public.promotion_items where promotion_id = p_promotion and role = 'regalo')) then
    perform app.fail('COMBO_SIN_PRODUCTOS');
  end if;
end;
$$;

create or replace function public.save_combo(p_company uuid, p_promotion uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id   uuid := coalesce(p_promotion, gen_random_uuid());
  v_mode text := p_payload->>'mode';
  v_name text := trim(coalesce(p_payload->>'name', ''));
  v_buy  smallint;
  v_gift smallint;
  v_cupo numeric := coalesce((p_payload->>'gift_stock')::numeric, 0);
begin
  perform app.require_permission(p_company, 'promociones.editar');
  -- Cantidades enteras y chicas: un texto raro da COMBO_INVALIDO, no un error de Postgres.
  if coalesce(p_payload->>'buy_qty', '') !~ '^\d{1,3}$'
     or (v_mode = 'regalo' and coalesce(p_payload->>'gift_qty', '') !~ '^\d{1,3}$')
     or v_cupo < 0 or v_cupo <> trunc(v_cupo) then
    perform app.fail('COMBO_INVALIDO');
  end if;
  v_buy  := (p_payload->>'buy_qty')::smallint;
  v_gift := case when v_mode = 'regalo' then (p_payload->>'gift_qty')::smallint end;
  if v_mode is null or v_mode not in ('regalo', 'precio') or char_length(v_name) not between 2 and 60
     or v_buy is null or v_buy < 1 or (v_mode = 'regalo' and (v_gift is null or v_gift < 1))
     or (v_mode = 'precio' and coalesce((p_payload->>'price')::numeric, 0) <= 0) then
    perform app.fail('COMBO_INVALIDO');
  end if;
  if p_promotion is null then
    insert into public.promotions (id, company_id, name, kind, combo_mode, value, buy_qty, gift_qty, gift_stock,
                                   max_uses, max_per_sale, starts_at, ends_at)
    values (v_id, p_company, v_name, 'combo', v_mode,
            case when v_mode = 'precio' then round((p_payload->>'price')::numeric, 2) end,
            v_buy, v_gift, case when v_mode = 'regalo' then v_cupo end,
            (p_payload->>'max_uses')::integer, (p_payload->>'max_per_sale')::numeric, now(),
            coalesce((p_payload->>'ends_at')::timestamptz, now() + interval '5 years'));
  else
    -- El cupo de regalos no se toca aquí (adjust_combo_gifts lo deja en la bitácora).
    update public.promotions
       set name = v_name, combo_mode = v_mode, buy_qty = v_buy, gift_qty = v_gift,
           value = case when v_mode = 'precio' then round((p_payload->>'price')::numeric, 2) end,
           gift_stock = case when v_mode = 'regalo' then coalesce(gift_stock, 0) end,
           -- Lo que no viene en el payload se queda como estaba (no se borran topes ni la fecha de fin).
           max_uses = case when p_payload ? 'max_uses' then (p_payload->>'max_uses')::integer else max_uses end,
           max_per_sale = case when p_payload ? 'max_per_sale' then (p_payload->>'max_per_sale')::numeric else max_per_sale end,
           ends_at = coalesce((p_payload->>'ends_at')::timestamptz, ends_at)
     where id = p_promotion and company_id = p_company and kind = 'combo' and status in ('borrador', 'pausada');
    if not found then
      perform app.fail('COMBO_NO_EDITABLE');
    end if;
  end if;
  perform app.combo_save_items(p_company, v_id, v_mode, p_payload->'items');
  perform app.audit(p_company, 'combo.guardar', 'promotions', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: activar, pausar o terminar un combo.
-- ---------------------------------------------------------------------
create or replace function public.set_combo_status(p_company uuid, p_promotion uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old text;
begin
  perform app.require_permission(p_company, 'promociones.editar');
  select status into v_old from public.promotions
   where id = p_promotion and company_id = p_company and kind = 'combo' for update;
  if v_old is null or p_status is null or p_status not in ('activa', 'pausada', 'terminada')
     or v_old in ('terminada', 'anulada')
     or (p_status = 'activa' and v_old not in ('borrador', 'pausada'))
     or (p_status = 'pausada' and v_old <> 'activa') then
    perform app.fail('COMBO_ESTADO_INVALIDO', coalesce(v_old, 'null') || ' → ' || coalesce(p_status, 'null'));
  end if;
  if p_status = 'activa' then
    perform app.require_owner();   -- también lo exige el trigger promotions_combo_guard
  end if;
  update public.promotions set status = p_status where id = p_promotion;
  perform app.audit(p_company, 'combo.estado', 'promotions', p_promotion::text,
                    jsonb_build_object('status', v_old), jsonb_build_object('status', p_status));
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: sumar (o corregir) el cupo de regalos: «llegaron 36 docenas
-- bonificadas, 18 son para combos».
-- ---------------------------------------------------------------------
create or replace function public.adjust_combo_gifts(p_company uuid, p_promotion uuid, p_delta numeric)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  v_old numeric;
  v_new numeric;
begin
  perform app.require_permission(p_company, 'promociones.editar');
  perform app.require_owner();   -- el cupo es mercadería a Q0: lo decide el Dueño
  select gift_stock into v_old from public.promotions
   where id = p_promotion and company_id = p_company and combo_mode = 'regalo'
     and status not in ('terminada', 'anulada') for update;
  if v_old is null or p_delta is null or p_delta = 0 or p_delta <> trunc(p_delta) or v_old + p_delta < 0 then
    perform app.fail('COMBO_CUPO_INVALIDO');
  end if;
  v_new := v_old + p_delta;
  update public.promotions set gift_stock = v_new where id = p_promotion;
  perform app.audit(p_company, 'combo.cupo', 'promotions', p_promotion::text,
                    jsonb_build_object('gift_stock', v_old), jsonb_build_object('gift_stock', v_new));
  return v_new;
end;
$$;

-- ---------------------------------------------------------------------
-- Lectura: combos para administrar (todos menos anulados) y para vender
-- (activos hoy, con cupo). Los de vender traen sus productos como
-- pos_search (sabores con existencia por bodega y precios).
-- ---------------------------------------------------------------------
create or replace function app.combo_json(p_promo public.promotions)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_promo.id, 'nombre', p_promo.name, 'modo', p_promo.combo_mode, 'estado', p_promo.status,
    'paga', p_promo.buy_qty, 'regalo', p_promo.gift_qty, 'precio', p_promo.value,
    'cupo_regalos', p_promo.gift_stock, 'tope_total', p_promo.max_uses, 'tope_venta', p_promo.max_per_sale,
    'termina', p_promo.ends_at,
    'usados', (select coalesce(sum(u.quantity), 0) from public.promotion_usage u
                 join public.sales s on s.id = u.sale_id
                where u.promotion_id = p_promo.id and s.status <> 'anulada'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'presentacion_id', i.presentation_id, 'variante_id', i.variant_id, 'rol', i.role,
               'producto_id', pr.product_id, 'producto', p.name, 'presentacion', pr.name,
               'variante', v.name)
             order by i.role, p.name, pr.factor)
        from public.promotion_items i
        join public.presentations pr on pr.id = i.presentation_id
        join public.products p on p.id = pr.product_id
        left join public.product_variants v on v.id = i.variant_id
       where i.promotion_id = p_promo.id), '[]'::jsonb));
$$;

create or replace function public.list_combos(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'promociones.editar');
  return coalesce((select jsonb_agg(app.combo_json(pr) order by pr.status = 'activa' desc, lower(pr.name))
                     from public.promotions pr
                    where pr.company_id = p_company and pr.kind = 'combo'
                      and pr.status not in ('anulada', 'terminada')), '[]'::jsonb);
end;
$$;

-- Con la caja: devuelve también las ubicaciones en orden de recorrido (la de la caja primero),
-- igual que pos_search, para que un combo agregado antes de buscar saque primero de la Tienda.
drop function if exists public.pos_combos(uuid, uuid);
create or replace function public.pos_combos(p_company uuid, p_register uuid, p_price_list uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_ids  uuid[];
  v_loc  uuid;
  v_ubic jsonb;
begin
  perform app.require_permission(p_company, 'venta.confirmar');
  select location_id into v_loc from public.cash_registers
   where id = p_register and company_id = p_company and not archived;
  if not found then
    perform app.fail('CAJA_INVALIDA');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', name)
                            order by (id = v_loc) desc, pick_order, lower(name)), '[]'::jsonb)
    into v_ubic
    from public.locations where company_id = p_company and is_sellable and not archived;
  select array_agg(pr.id) into v_ids
    from public.promotions pr
   where pr.company_id = p_company and pr.kind = 'combo' and pr.status = 'activa'
     and now() >= pr.starts_at and now() < pr.ends_at
     and (pr.weekdays is null
          or extract(isodow from now() at time zone 'America/Guatemala')::smallint = any (pr.weekdays))
     and (pr.combo_mode <> 'regalo' or pr.gift_stock >= pr.gift_qty);
  return jsonb_build_object(
    'ubicaciones', v_ubic,
    'combos', coalesce((select jsonb_agg(c.j order by c.j->>'nombre')
                          from (select app.combo_json(pr) as j from public.promotions pr
                                 where pr.id = any (coalesce(v_ids, '{}'))) c
                         where c.j->>'tope_total' is null
                            or (c.j->>'usados')::numeric < (c.j->>'tope_total')::numeric), '[]'::jsonb),
    'productos', coalesce((
      select jsonb_agg(app.pos_product_json(p_company, p_price_list, x.product_id))
        from (select distinct pr.product_id
                from public.promotion_items i join public.presentations pr on pr.id = i.presentation_id
               where i.promotion_id = any (coalesce(v_ids, '{}'))) x), '[]'::jsonb));
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------
revoke all on function app.check_combo_line(uuid, uuid, uuid, uuid, uuid, text) from public;
revoke all on function app.sale_combos_confirm(public.sales) from public;
revoke all on function app.combo_save_items(uuid, uuid, text, jsonb) from public;
revoke all on function app.combo_json(public.promotions) from public;
revoke all on function app.sales_combos_trigger() from public;
revoke all on function app.promotions_combo_guard() from public;
revoke all on function public.save_combo(uuid, uuid, jsonb) from public;
revoke all on function public.set_combo_status(uuid, uuid, text) from public;
revoke all on function public.adjust_combo_gifts(uuid, uuid, numeric) from public;
revoke all on function public.list_combos(uuid) from public;
revoke all on function public.pos_combos(uuid, uuid, uuid) from public;
grant execute on function
  public.save_combo(uuid, uuid, jsonb),
  public.set_combo_status(uuid, uuid, text),
  public.adjust_combo_gifts(uuid, uuid, numeric),
  public.list_combos(uuid),
  public.pos_combos(uuid, uuid, uuid)
to authenticated;
