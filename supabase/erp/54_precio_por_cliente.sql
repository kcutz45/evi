-- =====================================================================
-- 54_precio_por_cliente.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: (1) Asignar a cada cliente su lista de precios (Público,
--            Mayorista…). (2) Que la escala de las unidades sueltas cuente
--            también lo que va en blíster o caja. (3) Volver a leer los
--            productos del ticket con los precios de otro cliente.
--
-- POR QUÉ EXISTE: Prueba con cliente del 27-dic-2026
--            (docs/CAMBIOS_PRUEBA_CLIENTE.md): la lista Mayorista existía
--            pero nadie podía asignarla, y 3 blísteres + 5 unidades cobraba
--            las 5 a precio de una sola.
--
-- REGLAS:
--   - Cambiar la lista de un cliente es de quien edita precios (o el Dueño).
--     El vendedor crea clientes, pero no les pone Mayorista.
--   - confirm_sale cobra con la lista del cliente, no con la que mande la
--     pantalla: LISTA_NO_AUTORIZADA si no coinciden.
--   - La presentación de 1 mide su escala con todas las unidades del
--     producto en la venta. Las demás, como antes: su propia cantidad.
--   - confirm_sale y save_customer salen de 38. Si se vuelve a correr 34 o
--     38, hay que correr este otra vez.
--   - Re-ejecutable. La pantalla nueva y este archivo van juntos.
--
-- DEPENDE DE: 01 a 53. PROBADO EN: tests/precio_cliente.mjs
-- USADO EN:   services/erp/fiadoService.ts, services/erp/ventaService.ts
-- =====================================================================

-- Con cuánto se busca la escala de una línea sin promoción.
create or replace function app.sale_scale_qty(p_company uuid, p_presentation uuid, p_lines jsonb)
returns numeric language sql stable set search_path = '' as $$
  select case when max(yo.factor) = 1
              then sum((x.value->>'quantity')::numeric * pr.factor)
              else sum((x.value->>'quantity')::numeric) filter (where pr.id = p_presentation) end
    from jsonb_array_elements(p_lines) x
    join public.presentations pr on pr.id = (x.value->>'presentation_id')::uuid and pr.company_id = p_company
    join public.presentations yo on yo.id = p_presentation and yo.product_id = pr.product_id
   where x.value->>'promotion_id' is null;
$$;

-- Candado: aunque se escriba directo en la tabla, la lista del cliente solo
-- la cambia quien edita precios.
create or replace function app.customers_price_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.price_list_id is not distinct from (case when tg_op = 'UPDATE' then old.price_list_id end) then
    return new;
  end if;
  if auth.uid() is not null
     and not (app.has_permission(new.company_id, 'precios.editar') or app.is_company_owner(new.company_id)) then
    perform app.fail('SIN_PERMISO');
  end if;
  if new.price_list_id is not null and not exists (
       select 1 from public.price_lists where id = new.price_list_id and company_id = new.company_id) then
    perform app.fail('LISTA_INVALIDA');
  end if;
  return new;
end;
$$;
drop trigger if exists customers_price_guard on public.customers;
create trigger customers_price_guard before insert or update on public.customers
  for each row execute function app.customers_price_guard();

-- ---------------------------------------------------------------------
-- Venta (38) con la lista del cliente y la escala por producto. Lo nuevo: «54».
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
    l := l - 'scale_qty';
    if l->>'promotion_id' is null then
      l := l || jsonb_build_object('scale_qty', app.sale_scale_qty(
        p_company, (l->>'presentation_id')::uuid, p_payload->'lines'));
    end if;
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

-- ---------------------------------------------------------------------
-- Crear o completar un cliente (38), ahora con su lista de precios.
-- p_payload = {"nombre", "nit"?, "telefono"?, "direccion"?, "lista_precio"?}
-- ---------------------------------------------------------------------
create or replace function public.save_customer(p_company uuid, p_customer uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_name  text := btrim(coalesce(p_payload->>'nombre', ''));
  v_nit   text := upper(regexp_replace(coalesce(p_payload->>'nit', ''), '[\s/-]', '', 'g'));
  v_phone text := nullif(btrim(coalesce(p_payload->>'telefono', '')), '');
  v_addr  text := nullif(btrim(coalesce(p_payload->>'direccion', '')), '');
  v_old   public.customers%rowtype;
  v_id    uuid;
  -- 54: sin la llave «lista_precio» no se toca; null = Público.
  v_set   boolean := p_payload ? 'lista_precio';
  v_list  uuid := nullif(p_payload->>'lista_precio', '')::uuid;
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not (app.has_permission(p_company, 'clientes.editar') or app.is_company_owner(p_company)) then
    perform app.fail('SIN_PERMISO');
  end if;
  v_nit := coalesce(nullif(v_nit, ''), 'CF');
  if char_length(v_name) not between 1 and 120 or v_nit !~ '^(CF|[0-9]{1,12}[0-9K])$'
     or char_length(coalesce(v_phone, '')) > 30 or char_length(coalesce(v_addr, '')) > 200 then
    perform app.fail('DATO_INVALIDO');
  end if;
  -- Un cliente sin NIT no se llama como el genérico: se confundirían en caja.
if v_nit = 'CF' and lower(v_name) = 'consumidor final' then
  perform app.fail('CLIENTE_GENERICO');
end if;
if v_nit <> 'CF' and exists (select 1 from public.customers
                                where company_id = p_company and nit = v_nit
                                  and id is distinct from p_customer) then
    perform app.fail('NIT_REPETIDO', v_nit);
  end if;
  -- La principal se guarda como null: así sigue a la que esté de principal.
  if v_list is not null then
    select case when is_default then null else id end into v_list from public.price_lists
     where id = v_list and company_id = p_company and not archived;
    if not found then
      perform app.fail('LISTA_INVALIDA');
    end if;
  end if;
  if p_customer is null then
    begin
      insert into public.customers (company_id, nit, name, phone, address, price_list_id)
      values (p_company, v_nit, v_name, v_phone, v_addr, v_list)
      returning id into v_id;
    exception when unique_violation then
      -- Dos altas a la vez con el mismo NIT: la segunda cae aquí.
      perform app.fail('NIT_REPETIDO', v_nit);
    end;
    perform app.audit(p_company, 'cliente.crear', 'customers', v_id::text, null,
                      jsonb_build_object('nombre', v_name, 'nit', v_nit, 'lista_precio', v_list));
    return v_id;
  end if;
  select * into v_old from public.customers where id = p_customer and company_id = p_company for update;
  if v_old.id is null then
    perform app.fail('CLIENTE_INVALIDO');
  end if;
  if app.is_generic_customer(p_company, p_customer) then
    perform app.fail('CLIENTE_GENERICO');
  end if;
  begin
    update public.customers set name = v_name, nit = v_nit, phone = v_phone, address = v_addr,
           price_list_id = case when v_set then v_list else price_list_id end, updated_at = now()
     where id = p_customer;
  exception when unique_violation then
    perform app.fail('NIT_REPETIDO', v_nit);
  end;
  perform app.audit(p_company, 'cliente.editar', 'customers', p_customer::text,
    jsonb_build_object('nombre', v_old.name, 'nit', v_old.nit, 'telefono', v_old.phone, 'direccion', v_old.address,
                       'lista_precio', v_old.price_list_id),
    jsonb_build_object('nombre', v_name, 'nit', v_nit, 'telefono', v_phone, 'direccion', v_addr,
                       'lista_precio', case when v_set then v_list else v_old.price_list_id end));
  return p_customer;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: los mismos productos del ticket, con los precios de otra lista. Se
-- usa al cambiar de cliente con productos ya agregados.
-- ---------------------------------------------------------------------
create or replace function public.pos_products(p_company uuid, p_products uuid[], p_price_list uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'venta.confirmar');
  if coalesce(array_length(p_products, 1), 0) > 200 then
    perform app.fail('DATO_INVALIDO');
  end if;
  return coalesce((
    select jsonb_agg(app.pos_product_json(p_company, p_price_list, p.id))
      from public.products p
     where p.company_id = p_company and p.id = any(p_products) and not p.archived), '[]'::jsonb);
end;
$$;

revoke all on function app.sale_scale_qty(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function app.customers_price_guard() from public, anon, authenticated;
revoke execute on function public.confirm_sale(uuid, uuid, jsonb) from public, anon;
grant execute on function public.confirm_sale(uuid, uuid, jsonb) to authenticated;
revoke execute on function public.save_customer(uuid, uuid, jsonb) from public, anon;
grant execute on function public.save_customer(uuid, uuid, jsonb) to authenticated;
revoke execute on function public.pos_products(uuid, uuid[], uuid) from public, anon;
grant execute on function public.pos_products(uuid, uuid[], uuid) to authenticated;

notify pgrst, 'reload schema';
