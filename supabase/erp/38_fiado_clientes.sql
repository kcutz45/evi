  -- =====================================================================
  -- 38_fiado_clientes.sql — EVI ERP
  -- ---------------------------------------------------------------------
  -- PROPÓSITO: Fiado a clientes (Fase 5): lo que la app necesita encima del
  --            motor que ya existe (10: confirm_sale con is_credit y límite;
  --            11: register_payment, request_approval, decide_approval):
  --   1. El Dueño pone a cada cliente su límite, sus días de plazo o lo
  --      bloquea (set_customer_credit).
  --   2. Lista de clientes con lo que deben y lo vencido (customer_accounts).
  --   3. Estado de cuenta: ventas fiadas abiertas y abonos (customer_statement).
  --   4. Abonar: el abono paga primero la deuda más vieja; en efectivo entra
  --      al turno abierto de quien cobra y cuadra en el arqueo
  --      (register_customer_payment).
  --   5. Venta al fiado a clientes sin NIT (confirm_sale de 34, un cambio).
  --   6. Autorizaciones para la pantalla Pendientes (list_approvals).
  --   7. Crear o completar un cliente con o sin NIT (save_customer).
  --
  -- POR QUÉ EXISTE: Decidido con el dueño (7-dic-2026): se fía solo a
  --            clientes con límite; si la venta lo pasa, el Dueño la autoriza
  --            desde Pendientes; los abonos se cobran en Caja o en Clientes;
  --            el abono va a la deuda más vieja primero.
  --
  -- REGLAS:
  --   - Lo que se debe sale de las ventas: total - pagado de las ventas
  --     confirmadas. Un abono nunca pasa de lo que se debe (no hay saldo a
  --     favor por ahora).
  --   - Efectivo: solo con un turno abierto por quien cobra (si no, no
  --     cuadraría en ningún arqueo). Transferencia o tarjeta: a la cuenta de
  --     dinero que se elija; si quien cobra tiene turno abierto, también se
  --     anota en el turno (como en una venta).
  --   - Clientes sin NIT: se registran con solo el nombre y los datos se
  --     completan después (teléfono, NIT, dirección). Se les puede fiar si el
  --     Dueño les pone límite; nunca al «Consumidor final» genérico (el
  --     cliente CF más viejo de la empresa, el que usa la venta sin cliente).
  --     La factura de esas ventas sale a CF.
  --   - El límite, el plazo y el bloqueo solo los cambia el Dueño de la
  --     empresa (también si se intenta por la tabla directo: trigger).
  --   - Ver cuentas y abonar: quien tiene cobro.registrar (el cajero lo trae)
  --     o el Dueño de la empresa. Cambiar el límite: solo el Dueño.
  --   - Re-ejecutable.
  --
  -- DEPENDE DE: 01 a 37 (correr DESPUÉS de 34: redefine confirm_sale) (04 customers; 09 fail/audit/has_permission;
  --             10 customer_balance; 11 register_payment; 34 confirm_sale;
  --             31 is_company_owner; 34 require_company_owner).
  -- USADO EN:   services/erp/fiadoService.ts, services/erp/autorizacionService.ts
  -- =====================================================================
  
  -- El «Consumidor final» genérico: el cliente CF más viejo sin archivar
  -- (el mismo que app.sale_customer usa cuando la venta no trae cliente).
  create or replace function app.is_generic_customer(p_company uuid, p_customer uuid)
  returns boolean language sql stable security definer set search_path = '' as $$
    select coalesce(p_customer = (select id from public.customers
                                   where company_id = p_company and nit = 'CF' and not archived
                                   order by created_at limit 1), false);
  $$;
  
  -- Texto → uuid sin reventar: null si no tiene forma de uuid.
  create or replace function app.try_uuid(p_text text)
  returns uuid language sql immutable set search_path = '' as $$
    select case when p_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                then p_text::uuid end;
  $$;
  
  -- Límite, plazo y bloqueo: solo el Dueño de la empresa, aunque se escriba
  -- la tabla directo (quien tiene clientes.editar puede editar los datos).
  -- El «Consumidor final» genérico no se archiva ni cambia de NIT: si no,
  -- otro cliente sin NIT pasaría a ser el genérico (app.sale_customer).
  -- Sin sesión (SQL Editor) se deja pasar.
  create or replace function app.customers_credit_guard()
  returns trigger language plpgsql security definer set search_path = '' as $$
  begin
    -- El genérico es «el CF más viejo»: con sesión nadie escribe la fecha de
    -- alta (si no, un CF con fecha vieja pasaría a ser el genérico).
    if auth.uid() is not null then
      new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
    end if;
    if auth.uid() is not null and tg_op = 'UPDATE' and app.is_generic_customer(old.company_id, old.id)
       and (new.archived or new.nit <> 'CF') then
      perform app.fail('CLIENTE_GENERICO');
    end if;
    if auth.uid() is not null and not app.is_company_owner(new.company_id)
       and ((tg_op = 'INSERT' and (new.credit_limit > 0 or new.credit_days > 0 or new.credit_blocked))
         or (tg_op = 'UPDATE' and (new.credit_limit, new.credit_days, new.credit_blocked)
                                is distinct from (old.credit_limit, old.credit_days, old.credit_blocked))) then
      perform app.fail('SOLO_DUENO');
    end if;
    return new;
  end;
  $$;
  drop trigger if exists customers_credit_guard on public.customers;
  create trigger customers_credit_guard before insert or update on public.customers
    for each row execute function app.customers_credit_guard();
  
  -- Una venta fiada necesita un cliente con nombre; ya no exige NIT.
  -- «not valid»: rige para lo nuevo sin revisar (ni bloquear) las ventas viejas.
  alter table public.sales drop constraint if exists sales_credit_named;
  alter table public.sales add constraint sales_credit_named check (not is_credit or customer_name <> '') not valid;
  
  -- Buscar un abono por su clave de intento (reintentos).
  create index if not exists payments_idem_idx on public.payments (company_id, idempotency_key)
    where idempotency_key is not null;
  
  -- Quien puede ver cuentas de clientes y abonar.
  create or replace function app.require_collector(p_company uuid)
  returns void language plpgsql stable security definer set search_path = '' as $$
  begin
    if auth.uid() is null then
      perform app.fail('SIN_SESION');
    end if;
    if not (app.has_permission(p_company, 'cobro.registrar') or app.is_company_owner(p_company)) then
      perform app.fail('SIN_PERMISO');
    end if;
  end;
  $$;
  
  -- Lo que debe un cliente, venta por venta (las fiadas abiertas), de la
  -- venta más vieja a la más nueva: en ese orden se reparten los abonos.
  create or replace function app.customer_open_sales(p_company uuid, p_customer uuid)
  returns table (sale_id uuid, numero text, fecha timestamptz, vence date, total numeric, pagado numeric, pendiente numeric)
  language sql stable security definer set search_path = '' as $$
    select s.id, s.number, s.confirmed_at, s.due_date, s.total, s.amount_paid, s.total - s.amount_paid
      from public.sales s
     where s.company_id = p_company and s.customer_id = p_customer
       and s.status = 'confirmada' and s.amount_paid < s.total
     order by s.confirmed_at, s.id;
  $$;
  
  -- ---------------------------------------------------------------------
  -- 1. Límite, plazo y bloqueo (solo el Dueño)
  -- ---------------------------------------------------------------------
  create or replace function public.set_customer_credit(p_company uuid, p_customer uuid, p_limit numeric,
                                                        p_days integer, p_blocked boolean)
  returns void language plpgsql security definer set search_path = '' as $$
  declare
    v_old public.customers%rowtype;
  begin
    perform app.require_company_owner(p_company);
    if p_limit is null or p_limit < 0 or p_limit > 9999999 or p_days is null or p_days not between 0 and 180
       or p_blocked is null then
      perform app.fail('DATO_INVALIDO');
    end if;
    select * into v_old from public.customers where id = p_customer and company_id = p_company for update;
    if v_old.id is null then
      perform app.fail('CLIENTE_INVALIDO');
    end if;
    if app.is_generic_customer(p_company, p_customer) and (p_limit > 0 or p_days > 0) then
      perform app.fail('CREDITO_SIN_CLIENTE', 'elegí al cliente por su nombre');
    end if;
    update public.customers
       set credit_limit = round(p_limit, 2), credit_days = p_days, credit_blocked = p_blocked, updated_at = now()
     where id = p_customer;
    perform app.audit(p_company, 'cliente.credito', 'customers', p_customer::text,
      jsonb_build_object('limite', v_old.credit_limit, 'dias', v_old.credit_days, 'bloqueado', v_old.credit_blocked),
      jsonb_build_object('limite', round(p_limit, 2), 'dias', p_days, 'bloqueado', p_blocked));
  end;
  $$;
  
  -- ---------------------------------------------------------------------
  -- 2. Clientes con su cuenta
  -- ---------------------------------------------------------------------
  create or replace function public.customer_accounts(p_company uuid, p_query text default null)
  returns jsonb language plpgsql stable security definer set search_path = '' as $$
  declare
    v_q       text := nullif(btrim(coalesce(p_query, '')), '');
    v_generic uuid := (select id from public.customers
                        where company_id = p_company and nit = 'CF' and not archived
                        order by created_at limit 1);
  begin
    perform app.require_collector(p_company);
    -- Primero los que deben (aunque estén archivados: la deuda sigue), luego
    -- por nombre. El tope va después de ordenar: ningún deudor se esconde.
    return coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', x.id, 'nombre', x.name, 'nit', x.nit, 'telefono', x.phone, 'archivado', x.archived,
               'limite', x.credit_limit, 'dias', x.credit_days, 'bloqueado', x.credit_blocked,
               'debe', x.debe, 'vencido', x.vencido, 'vence_primero', x.vence_primero)
             order by x.debe desc, lower(x.name))
        from (select c.*, coalesce(d.debe, 0) as debe, coalesce(d.vencido, 0) as vencido, d.vence_primero
                from public.customers c
                left join lateral (
                  select sum(s.total - s.amount_paid) as debe,
                         sum(s.total - s.amount_paid) filter (where s.due_date < app.gt_today()) as vencido,
                         min(s.due_date) as vence_primero
                    from public.sales s
                   where s.company_id = p_company and s.customer_id = c.id
                     and s.status = 'confirmada' and s.amount_paid < s.total) d on true
               where c.company_id = p_company and c.id is distinct from v_generic
                 and (not c.archived or coalesce(d.debe, 0) > 0)
                 and (v_q is null or c.name ilike '%' || v_q || '%' or c.nit ilike v_q || '%')
               order by coalesce(d.debe, 0) desc, lower(c.name) limit 300) x), '[]'::jsonb);
  end;
  $$;
  
  -- ---------------------------------------------------------------------
  -- 3. Estado de cuenta
  -- ---------------------------------------------------------------------
  create or replace function public.customer_statement(p_company uuid, p_customer uuid)
  returns jsonb language plpgsql stable security definer set search_path = '' as $$
  declare
    v_c    public.customers%rowtype;
    v_sees boolean;
  begin
    perform app.require_collector(p_company);
    select * into v_c from public.customers where id = p_customer and company_id = p_company;
    if v_c.id is null then
      perform app.fail('CLIENTE_INVALIDO');
    end if;
    -- Cierre a ciegas (35): quien no supervisa la caja ve la fecha de cada
    -- abono pero no el monto ni la forma; sumándolos sabría el efectivo de
    -- los turnos. Lo que se debe sí lo ve (hace falta para cobrar).
    v_sees := app.sees_cash(p_company);
    return jsonb_build_object(
      've_montos', v_sees,
      'cliente', jsonb_build_object('id', v_c.id, 'nombre', v_c.name, 'nit', v_c.nit, 'telefono', v_c.phone,
                                    'direccion', v_c.address, 'archivado', v_c.archived,
                                    'limite', v_c.credit_limit, 'dias', v_c.credit_days, 'bloqueado', v_c.credit_blocked),
      'pendientes', coalesce((select jsonb_agg(jsonb_build_object(
                       'id', o.sale_id, 'numero', o.numero, 'fecha', o.fecha, 'vence', o.vence,
                       'total', o.total, 'pagado', o.pagado, 'pendiente', o.pendiente))
                     from app.customer_open_sales(p_company, p_customer) o), '[]'::jsonb),
      'abonos', coalesce((select jsonb_agg(jsonb_build_object(
                    'id', p.id, 'fecha', p.created_at,
                    'monto', case when v_sees then p.amount end, 'forma', case when v_sees then p.method end,
                    'referencia', case when v_sees then p.reference end, 'estado', p.status,
                    'ventas', (select coalesce(jsonb_agg(jsonb_build_object(
                                        'numero', s.number, 'monto', case when v_sees then a.amount end)), '[]'::jsonb)
                                 from public.payment_allocations a join public.sales s on s.id = a.sale_id
                                where a.payment_id = p.id))
                  order by p.created_at desc)
                  from (select * from public.payments
                         where company_id = p_company and customer_id = p_customer and direction = 'entrante'
                           -- Abonos: los registra register_payment, que siempre guarda la
                           -- clave de intento; los cobros dentro de una venta (sale_post) no.
                           and idempotency_key is not null
                         order by created_at desc limit 50) p), '[]'::jsonb));
  end;
  $$;
  
  -- ---------------------------------------------------------------------
  -- 4. Abonar (a la deuda más vieja primero)
  -- p_payload = {"customer_id", "amount", "method": "efectivo"|"transferencia"|"tarjeta"|"deposito",
  --              "money_account_id"? (obligatorio si no es efectivo), "reference"?}
  -- ---------------------------------------------------------------------
  -- Reintento del mismo abono (se perdió la respuesta): devuelve el pago ya
  -- hecho, aunque mientras tanto se haya cerrado el turno. La misma clave con
  -- otro cliente o monto es un error, no un reintento.
  create or replace function app.customer_payment_retry(p_company uuid, p_key uuid, p_customer uuid, p_amount numeric)
  returns uuid language plpgsql stable security definer set search_path = '' as $$
  declare
    v_pay public.payments%rowtype;
  begin
    select * into v_pay from public.payments where company_id = p_company and idempotency_key = p_key;
    if v_pay.id is not null and (v_pay.direction <> 'entrante' or v_pay.customer_id is distinct from p_customer
                                 or v_pay.amount <> p_amount) then
      perform app.fail('CLAVE_REUTILIZADA');
    end if;
    return v_pay.id;
  end;
  $$;
  
  create or replace function public.register_customer_payment(p_company uuid, p_key uuid, p_payload jsonb)
  returns uuid language plpgsql security definer set search_path = '' as $$
  declare
    v_existing uuid;
    v_customer uuid;
    v_amount   numeric;
    v_method   text := coalesce(p_payload->>'method', 'efectivo');
    v_ref      text := nullif(btrim(coalesce(p_payload->>'reference', '')), '');
    v_session  public.cash_sessions%rowtype;
    v_money    uuid;
    v_left     numeric;
    v_alloc    jsonb := '[]'::jsonb;
    o          record;
  begin
    perform app.require_collector(p_company);
    if p_key is null then
      perform app.fail('CLAVE_REQUERIDA');
    end if;
    -- Se valida antes de convertir: un dato mal formado da PAGO_INVALIDO, no un error crudo.
    if coalesce(p_payload->>'amount', '') !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$'
       or v_method not in ('efectivo', 'transferencia', 'tarjeta', 'deposito') then
      perform app.fail('PAGO_INVALIDO');
    end if;
    v_amount := round((p_payload->>'amount')::numeric, 2);
    v_customer := app.try_uuid(p_payload->>'customer_id');
    if v_amount <= 0 then
      perform app.fail('PAGO_INVALIDO');
    end if;
    v_existing := app.customer_payment_retry(p_company, p_key, v_customer, v_amount);
    if v_existing is not null then
      return v_existing;
    end if;
    if not exists (select 1 from public.customers where id = v_customer and company_id = p_company)
       or app.is_generic_customer(p_company, v_customer) then
      perform app.fail('CLIENTE_INVALIDO');
    end if;
    -- Sin número de boleta no se detecta una transferencia anotada dos veces.
    if v_method in ('transferencia', 'deposito') and v_ref is null then
      perform app.fail('FALTA_REFERENCIA', 'escribí el número de la boleta o la transferencia');
    end if;
  
    -- Turno abierto de quien cobra (el más reciente si hubiera varios).
    select * into v_session from public.cash_sessions
     where company_id = p_company and opened_by = auth.uid() and status = 'abierta'
     order by opened_at desc limit 1;
    if v_method = 'efectivo' then
      if v_session.id is null then
        perform app.fail('ABRI_CAJA_PARA_COBRAR');
      end if;
      v_money := (select money_account_id from public.cash_registers where id = v_session.register_id);
    else
      v_money := (select id from public.money_accounts
                   where id = app.try_uuid(p_payload->>'money_account_id') and company_id = p_company and not archived);
      if v_money is null then
        perform app.fail('CUENTA_INVALIDA', 'elegí a qué cuenta entró el dinero');
      end if;
    end if;
  
    -- Reparto: la deuda más vieja primero. Se bloquean las ventas para que
    -- dos abonos a la vez no cobren lo mismo.
    perform 1 from public.sales
     where company_id = p_company and customer_id = v_customer and status = 'confirmada' and amount_paid < total
     order by id
     for update;
    -- Otra vez el reintento, ya con el bloqueo: si el primero todavía corría,
    -- aquí ya terminó y se devuelve su pago.
    v_existing := app.customer_payment_retry(p_company, p_key, v_customer, v_amount);
    if v_existing is not null then
      return v_existing;
    end if;
    v_left := v_amount;
    for o in select * from app.customer_open_sales(p_company, v_customer) loop
      exit when v_left <= 0;
      v_alloc := v_alloc || jsonb_build_array(jsonb_build_object('document_id', o.sale_id, 'amount', least(v_left, o.pendiente)));
      v_left := v_left - least(v_left, o.pendiente);
    end loop;
    if v_left > 0 then
      perform app.fail('ABONO_MAYOR_A_LA_DEUDA', (v_amount - v_left)::text);
    end if;
  
    return public.register_payment(p_company, p_key, jsonb_build_object(
      'direction', 'entrante', 'customer_id', v_customer, 'money_account_id', v_money,
      'method', v_method, 'reference', v_ref,
      'amount', v_amount, 'cash_session_id', v_session.id, 'allocations', v_alloc));
  end;
  $$;
  
  -- ---------------------------------------------------------------------
  -- 5. Venta (34) con las reglas nuevas de fiado. Igual a la de 34 salvo los
  --    chequeos marcados «38». OJO: si se vuelve a correr 34 después de esta,
  --    vuelven las reglas viejas; cualquier cambio a confirm_sale va aquí o en
  --    un archivo nuevo.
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
    v_list_id := coalesce((p_payload->>'price_list_id')::uuid, v_cust.price_list_id);
  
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
        l := l || jsonb_build_object('scale_qty', (
          select sum((x->>'quantity')::numeric) from jsonb_array_elements(p_payload->'lines') x
           where (x->>'presentation_id')::uuid = (l->>'presentation_id')::uuid and x->>'promotion_id' is null));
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
  -- 6. Autorizaciones para Pendientes
  -- Quien decide ve las pendientes de la empresa y las últimas decididas;
  -- los demás ven solo las suyas (para saber si ya se la aprobaron).
  -- ---------------------------------------------------------------------
  create or replace function public.list_approvals(p_company uuid)
  returns jsonb language plpgsql stable security definer set search_path = '' as $$
  declare
    v_decide boolean;
  begin
    if auth.uid() is null or not app.is_member(p_company) then
      perform app.fail('SIN_PERMISO');
    end if;
    v_decide := app.has_permission(p_company, 'autorizacion.decidir');
    return jsonb_build_object('puede_decidir', v_decide, 'lista', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', r.id, 'tipo', r.kind, 'estado', r.status, 'monto', r.amount, 'porcentaje', r.percent,
               'motivo', r.reason, 'pedida_en', r.requested_at, 'decidida_en', r.decided_at, 'nota', r.decision_note,
               'pidio', coalesce(nullif(up.full_name, ''), 'Alguien del equipo'), 'mia', r.requested_by = auth.uid(),
               'cliente', (select c.name from public.customers c
                            where c.company_id = p_company
                              and c.id = app.try_uuid(r.payload->>'customer_id')),
               'total', r.payload->>'expected_total')
             order by (r.status = 'pendiente') desc, r.requested_at desc)
        from (select * from public.approval_requests a
               where a.company_id = p_company
                 and (a.requested_by = auth.uid() or v_decide)
                 -- Diferencias de caja y liquidaciones: solo quien supervisa la caja (35).
                 and (a.kind not in ('diferencia_caja', 'liquidacion') or app.sees_cash(p_company))
                 and (a.status = 'pendiente' or a.requested_at > now() - interval '7 days')
               -- Pendientes primero ANTES del tope: ninguna pendiente se esconde.
               order by (a.status = 'pendiente') desc, a.requested_at desc limit 100) r
        left join public.user_profiles up on up.id = r.requested_by), '[]'::jsonb));
  end;
  $$;
  
  -- ---------------------------------------------------------------------
  -- 7. Crear o completar un cliente (datos que se van dando de a poco)
  -- p_payload = {"nombre", "nit"? (vacío = CF), "telefono"?, "direccion"?}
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
    if p_customer is null then
      begin
        insert into public.customers (company_id, nit, name, phone, address)
        values (p_company, v_nit, v_name, v_phone, v_addr)
        returning id into v_id;
      exception when unique_violation then
        -- Dos altas a la vez con el mismo NIT: la segunda cae aquí.
        perform app.fail('NIT_REPETIDO', v_nit);
      end;
      perform app.audit(p_company, 'cliente.crear', 'customers', v_id::text, null,
                        jsonb_build_object('nombre', v_name, 'nit', v_nit));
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
      update public.customers set name = v_name, nit = v_nit, phone = v_phone, address = v_addr, updated_at = now()
       where id = p_customer;
    exception when unique_violation then
      perform app.fail('NIT_REPETIDO', v_nit);
    end;
    perform app.audit(p_company, 'cliente.editar', 'customers', p_customer::text,
      jsonb_build_object('nombre', v_old.name, 'nit', v_old.nit, 'telefono', v_old.phone, 'direccion', v_old.address),
      jsonb_build_object('nombre', v_name, 'nit', v_nit, 'telefono', v_phone, 'direccion', v_addr));
    return p_customer;
  end;
  $$;
  
  revoke all on function app.require_collector(uuid) from public, anon, authenticated;
  revoke all on function app.is_generic_customer(uuid, uuid) from public, anon, authenticated;
  revoke all on function app.try_uuid(text) from public, anon, authenticated;
  revoke all on function app.customers_credit_guard() from public, anon, authenticated;
  revoke all on function app.customer_open_sales(uuid, uuid) from public, anon, authenticated;
  revoke all on function app.customer_payment_retry(uuid, uuid, uuid, numeric) from public, anon, authenticated;
  revoke execute on function public.set_customer_credit(uuid, uuid, numeric, integer, boolean) from public, anon;
  grant execute on function public.set_customer_credit(uuid, uuid, numeric, integer, boolean) to authenticated;
  revoke execute on function public.customer_accounts(uuid, text) from public, anon;
  grant execute on function public.customer_accounts(uuid, text) to authenticated;
  revoke execute on function public.customer_statement(uuid, uuid) from public, anon;
  grant execute on function public.customer_statement(uuid, uuid) to authenticated;
  revoke execute on function public.register_customer_payment(uuid, uuid, jsonb) from public, anon;
  grant execute on function public.register_customer_payment(uuid, uuid, jsonb) to authenticated;
  revoke execute on function public.list_approvals(uuid) from public, anon;
  grant execute on function public.list_approvals(uuid) to authenticated;
  revoke execute on function public.save_customer(uuid, uuid, jsonb) from public, anon;
  grant execute on function public.save_customer(uuid, uuid, jsonb) to authenticated;
  
  notify pgrst, 'reload schema';
