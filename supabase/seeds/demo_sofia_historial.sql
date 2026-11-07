
/*
   demo_sofia_historial.sql — EVI · MUCHO MÁS HISTORIAL DE PRUEBA
   ---------------------------------------------------------------------
   PROPÓSITO: Llenar 18 meses hacia atrás en la cuenta de Sofía para ver
              el Reporte, Dinero y el historial de cuentas con años de uso:
              salario con aumento, Bono 14 (julio), Aguinaldo (diciembre),
              útiles (enero), eventos cerrados, cuentas divididas ya
              cobradas, transferencias y abonos a metas.

   SE SUMA A demo_sofia.sql: los meses que ya llenó ese script se saltan,
   y lo que Sofía registró a mano no se toca. También funciona solo.

   REQUISITOS: la cuenta de Sofía existe y ya se aplicó la migración
   migrations/20261024c_cuentas_y_metas.sql.

   CÓMO SE USA: SQL Editor de Supabase → pegar todo → Run. Cambiá v_correo
   (más abajo) si hace falta. Se puede correr varias veces: borra lo que
   creó antes (metadata.seed = 'sofia-historial') y lo vuelve a crear.
   Siempre genera los mismos montos para un mes dado.

   OJO: es dinero ficticio que SÍ suma a los saldos de las cuentas.
*/

-- ---------------------------------------------------------------------
-- Ayudantes temporales (solo existen durante esta ejecución).
-- ---------------------------------------------------------------------
-- Número entre 0 y 1 que siempre da lo mismo para el mismo texto: los
-- montos parecen al azar, pero cada corrida genera los mismos.
create or replace function pg_temp.azar(p_texto text) returns numeric
language sql immutable as $$
  select (abs(hashtext(p_texto)::bigint) % 10000) / 10000.0
$$;

-- Día del mes sin pasarse del último (el 30 de febrero no existe).
create or replace function pg_temp.dia(p_mes date, p_dia int) returns date
language sql immutable as $$
  select least(p_mes + (p_dia - 1), (p_mes + interval '1 month - 1 day')::date)
$$;

-- Categoría del sistema o propia; si no existe, la de respaldo.
create or replace function pg_temp.cat(p_nombre text, p_tipo text, p_user uuid) returns uuid
language sql stable as $$
  select id from public.categories
   where kind = p_tipo and (user_id is null or user_id = p_user)
     and name in (p_nombre, case when p_tipo = 'egreso' then 'Otros' else 'Otros ingresos' end)
   order by (name = p_nombre) desc limit 1
$$;

do $$
declare
  v_correo  text := 'sofia@correo.com';   -- ← cambiá esto por el correo real de Sofía
  v_meses   int  := 18;                   -- ← cuántos meses hacia atrás
  v_user    uuid;
  v_seed    jsonb := '{"seed": "sofia-historial"}';
  v_hoy     date := public.gt_today();
  v_primero date := date_trunc('month', public.gt_today())::date;
  v_mes     date;
  v_atras   int;
  v_salario numeric;
  v_efectivo uuid; v_banco uuid; v_digital uuid;
  v_mov     uuid;
  v_evento  uuid;
  v_moto    uuid; v_cancun uuid;
  v_ev      record;
  v_abonado numeric := 0;
begin
  -- ------------------------------------------------------------------
  -- 0. ¿Quién es Sofía?
  -- ------------------------------------------------------------------
  if to_regclass('public.accounts') is null then
    raise exception 'Primero aplicá migrations/20261024c_cuentas_y_metas.sql';
  end if;
  select id into v_user from auth.users where lower(email) = lower(v_correo);
  if v_user is null then
    if (select count(*) from public.profiles where full_name ilike 'sof%') > 1 then
      raise exception 'Hay varios perfiles que empiezan con "Sof": poné el correo en v_correo';
    end if;
    select p.id into v_user from public.profiles p where p.full_name ilike 'sof%';
  end if;
  if v_user is null then
    raise exception 'No encontré a Sofía. Poné su correo en v_correo';
  end if;
  -- Simula la sesión de Sofía: auth.uid() devuelve su id en esta transacción.
  perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);

  -- ------------------------------------------------------------------
  -- 1. Limpieza de la corrida anterior (solo lo de este script)
  -- ------------------------------------------------------------------
  delete from public.savings_goals where user_id = v_user and metadata @> v_seed;
  delete from public.movements     where user_id = v_user and metadata @> v_seed;
  delete from public.events        where user_id = v_user and metadata @> v_seed;
  delete from public.account_transfers where user_id = v_user and note like '[hist]%';

  -- ------------------------------------------------------------------
  -- 2. Cuentas: usa las que Sofía ya tiene, por tipo.
  -- ------------------------------------------------------------------
  select id into v_efectivo from public.accounts
   where user_id = v_user and not archived order by (kind = 'efectivo') desc, created_at limit 1;
  if v_efectivo is null then
    insert into public.accounts (user_id, name, kind, icon) values (v_user, 'Efectivo', 'efectivo', 'wallet')
    returning id into v_efectivo;
  end if;
  select id into v_banco from public.accounts
   where user_id = v_user and not archived and kind = 'banco' order by (name = 'Banco Industrial') desc, created_at limit 1;
  select id into v_digital from public.accounts
   where user_id = v_user and not archived and kind = 'digital' order by created_at limit 1;
  v_banco := coalesce(v_banco, v_efectivo);
  v_digital := coalesce(v_digital, v_efectivo);

  -- ------------------------------------------------------------------
  -- 3. Metas de este historial (se abonan cada mes)
  -- ------------------------------------------------------------------
  insert into public.savings_goals (user_id, name, icon, target_amount, metadata)
  values (v_user, 'Enganche de la moto', 'car', 15000, v_seed) returning id into v_moto;
  insert into public.savings_goals (user_id, name, icon, target_amount, metadata)
  values (v_user, 'Viaje a Cancún', 'plane', 3000, v_seed) returning id into v_cancun;

  -- ------------------------------------------------------------------
  -- 4. Mes por mes, del más viejo al actual
  -- ------------------------------------------------------------------
  for v_atras in reverse v_meses..0 loop
    v_mes := (v_primero - make_interval(months => v_atras))::date;

    -- Los meses que llenó demo_sofia.sql ya tienen sus datos.
    continue when exists (
      select 1 from public.movements m
       where m.user_id = v_user and m.metadata @> '{"seed": "sofia-demo"}'
         and date_trunc('month', m.occurred_on)::date = v_mes);

    -- Aumento de salario hace 9 meses.
    v_salario := case when v_atras > 9 then 4800 else 5250 end;

    -- Movimientos fijos y variables. prob = chance de que pase ese mes.
    insert into public.movements (user_id, type, amount, category_id, note, occurred_on, account_id, metadata)
    select v_user, p.tipo,
           round(p.base * (1 + p.vari * (pg_temp.azar(v_mes::text || p.nota || p.dia) - 0.5) * 2), 2),
           pg_temp.cat(p.cat, p.tipo, v_user), p.nota, pg_temp.dia(v_mes, p.dia),
           case p.cuenta when 'b' then v_banco when 'e' then v_efectivo else v_digital end, v_seed
      from (values
        ('ingreso', v_salario, 0.00, 'Salario',       'Salario',               1, 'b', 1.00),
        ('ingreso',  950.00,  0.40, 'Freelance',     'Trabajo de diseño',    18, 'd', 0.45),
        ('ingreso',  280.00,  0.35, 'Ventas',        'Venta de pulseras',    12, 'e', 0.50),
        ('ingreso',  400.00,  0.20, 'Remesas',       'Remesa de mi tío',     10, 'd', 0.25),
        ('egreso',  1500.00,  0.00, 'Vivienda',      'Renta del apartamento', 2, 'b', 1.00),
        ('egreso',   120.00,  0.00, 'Suscripciones', 'Netflix + Spotify',     3, 'b', 1.00),
        ('egreso',   175.00,  0.00, 'Gym',           'Mensualidad del gym',   5, 'b', 1.00),
        ('egreso',   310.00,  0.15, 'Vivienda',      'Luz y agua',            8, 'b', 1.00),
        ('egreso',   430.00,  0.25, 'Despensa',      'Súper La Torre',        6, 'b', 1.00),
        ('egreso',   390.00,  0.25, 'Despensa',      'Paiz',                 20, 'b', 1.00),
        ('egreso',   150.00,  0.10, 'Transporte',    'Gasolina',              9, 'b', 1.00),
        ('egreso',   150.00,  0.10, 'Transporte',    'Gasolina',             23, 'b', 0.80),
        ('egreso',    48.00,  0.30, 'Comida',        'Almuerzo en la U',      4, 'e', 1.00),
        ('egreso',    55.00,  0.30, 'Comida',        'Pollo Campero',        11, 'e', 0.85),
        ('egreso',    42.00,  0.30, 'Comida',        'Almuerzo',             15, 'e', 1.00),
        ('egreso',    38.00,  0.30, 'Comida',        'Café con Andrea',      19, 'e', 0.70),
        ('egreso',    72.00,  0.30, 'Comida',        'Shucos',               24, 'e', 0.75),
        ('egreso',    60.00,  0.30, 'Comida',        'Pizza',                27, 'e', 0.65),
        ('egreso',    28.00,  0.30, 'Transporte',    'Uber',                 13, 'd', 0.80),
        ('egreso',    32.00,  0.30, 'Transporte',    'Uber',                 25, 'd', 0.60),
        ('egreso',   190.00,  0.40, 'Salidas',       'Cine y cena',          16, 'b', 0.75),
        ('egreso',   140.00,  0.40, 'Salidas',       'Concierto',            26, 'd', 0.30),
        ('egreso',   210.00,  0.40, 'Salud',         'Farmacia',             14, 'b', 0.45),
        ('egreso',   180.00,  0.30, 'Salud',         'Consulta médica',      22, 'b', 0.20),
        ('egreso',   240.00,  0.45, 'Ropa',          'Ropa',                 21, 'b', 0.35),
        ('egreso',   300.00,  0.40, 'Estudio',       'Libros y copias',       7, 'b', 0.30),
        ('egreso',    75.00,  0.00, 'Otros',         'Corte de pelo',        17, 'e', 0.70),
        ('egreso',     8.00,  0.00, 'Transporte',    'Bus',                   3, 'e', 1.00),
        ('egreso',     8.00,  0.00, 'Transporte',    'Bus',                  18, 'e', 1.00),
        ('egreso',    12.00,  0.30, 'Comida',        'Tortrix y gaseosa',     2, 'e', 0.90),
        ('egreso',    28.00,  0.30, 'Comida',        'Desayuno',              6, 'e', 0.90),
        ('egreso',    18.00,  0.30, 'Comida',        'Refacción',             9, 'e', 0.90),
        ('egreso',    35.00,  0.40, 'Despensa',      'Tienda de la esquina', 13, 'e', 1.00),
        ('egreso',    35.00,  0.40, 'Despensa',      'Tienda de la esquina', 25, 'e', 0.90),
        ('egreso',    45.00,  0.30, 'Comida',        'Almuerzo',             21, 'e', 0.90),
        ('egreso',    30.00,  0.30, 'Comida',        'Helados',              29, 'e', 0.50),
        ('egreso',   120.00,  0.30, 'Salidas',       'Salida con amigas',    22, 'e', 0.70),
        ('egreso',    85.00,  0.30, 'Comida',        'Pedido a domicilio',   10, 'd', 0.90),
        ('egreso',    95.00,  0.30, 'Comida',        'Pedido a domicilio',   22, 'd', 0.80),
        ('egreso',   160.00,  0.50, 'Ropa',          'Compra en línea',      17, 'd', 0.50),
        ('egreso',    50.00,  0.00, 'Otros',         'Recarga de celular',    2, 'd', 1.00),
        ('egreso',    50.00,  0.00, 'Otros',         'Recarga de celular',   16, 'd', 0.90),
        ('egreso',   260.00,  0.40, 'Regalos',       'Regalo de cumpleaños', 28, 'b', 0.25)
      ) as p(tipo, base, vari, cat, nota, dia, cuenta, prob)
     where pg_temp.azar('prob' || v_mes::text || p.nota || p.dia) < p.prob
       and pg_temp.dia(v_mes, p.dia) <= v_hoy;

    -- Lo que pasa solo en ciertos meses del año en Guatemala.
    insert into public.movements (user_id, type, amount, category_id, note, occurred_on, account_id, metadata)
    select v_user, s.tipo, s.monto, pg_temp.cat(s.cat, s.tipo, v_user), s.nota, pg_temp.dia(v_mes, s.dia),
           case s.cuenta when 'b' then v_banco else v_efectivo end, v_seed
      from (values
        (1,  'egreso',  950.00,        'Estudio',  'Inscripción y útiles',   10, 'b'),
        (7,  'ingreso', v_salario,     'Salario',  'Bono 14',                14, 'b'),
        (11, 'egreso',  260.00,        'Comida',   'Fiambre de Todos Santos', 1, 'e'),
        (12, 'ingreso', v_salario,     'Salario',  'Aguinaldo',              12, 'b'),
        (12, 'egreso',  1250.00,       'Regalos',  'Regalos de Navidad',     20, 'b'),
        (12, 'egreso',  420.00,        'Comida',   'Tamales y ponche',       23, 'e')
      ) as s(num, tipo, monto, cat, nota, dia, cuenta)
     where s.num = extract(month from v_mes) and pg_temp.dia(v_mes, s.dia) <= v_hoy;

    -- Transferencias: cajero cada mes y al ahorro cada tanto.
    if v_banco <> v_efectivo and v_mes + 1 <= v_hoy then
      insert into public.account_transfers (user_id, from_account_id, to_account_id, amount, occurred_on, note)
      values (v_user, v_banco, v_efectivo, 500, v_mes + 1, '[hist] Cajero');
    end if;

    -- Metas: un abono al mes; a Cancún hasta completarla.
    if pg_temp.dia(v_mes, 16) <= v_hoy then
      insert into public.savings_contributions (user_id, goal_id, account_id, amount, occurred_on)
      values (v_user, v_moto, v_banco, 400, pg_temp.dia(v_mes, 16));
      if v_abonado < 3000 then
        insert into public.savings_contributions (user_id, goal_id, account_id, amount, occurred_on)
        values (v_user, v_cancun, v_banco, 300, pg_temp.dia(v_mes, 17));
        v_abonado := v_abonado + 300;
      end if;
    end if;

    -- Una cuenta dividida al mes. Las de hace más de 2 meses ya se cobraron.
    if pg_temp.dia(v_mes, 15) <= v_hoy then
      v_mov := public.create_split_expense(
        round(90 + pg_temp.azar('div' || v_mes::text) * 80, 2), pg_temp.cat('Salidas', 'egreso', v_user), null, 'Cena con la gente',
        json_build_array(
          json_build_object('name', (array['Cris','Ana','Luis','Andrea','Sebastian'])[1 + (v_atras % 5)], 'amount', 110),
          json_build_object('name', (array['Sebastian','Andrea','Cris','Luis','Ana'])[1 + (v_atras % 5)], 'amount', 95)
        )::jsonb, v_banco);
      update public.movements set occurred_on = pg_temp.dia(v_mes, 15), metadata = v_seed where id = v_mov;
      if v_atras > 2 then
        update public.receivables set status = 'cobrado', collected_account_id = v_efectivo where movement_id = v_mov;
        -- La fecha real del cobro (el trigger pone "ahora").
        update public.receivables set collected_at = (pg_temp.dia(v_mes, 25) + time '12:00') at time zone 'America/Guatemala'
         where movement_id = v_mov;
      end if;
    end if;

    -- Eventos cerrados en su mes del año.
    for v_ev in
      select * from (values
        (2,  'Cena de San Valentín',     'utensils',     400.00,  'Restaurante en Zona 10', array[['Comida','Cena','260'],['Regalos','Flores','120']]),
        (4,  'Semana Santa en Atitlán',  'tree-palm',   2500.00, 'Panajachel',    array[['Salidas','Hotel','1200'],['Comida','Comidas del viaje','650'],['Transporte','Lancha y gasolina','380'],['Otros','Recuerdos','240']]),
        (6,  'Cumpleaños de mamá',       'cake',         900.00,  'Casa de mis papás', array[['Comida','Pastel y comida','420'],['Regalos','Regalo','310'],['Otros','Decoración','85']]),
        (9,  'Fiestas patrias',          'party-popper', 500.00,  'Antigua',       array[['Salidas','Paseo','380'],['Comida','Almuerzo','260']]),
        (12, 'Posada familiar',          'gift',        1500.00,  'Casa de mis tíos', array[['Comida','Tamales y ponche','640'],['Regalos','Intercambio','520'],['Otros','Adornos','190']])
      ) as e(num, nombre, icono, presupuesto, lugar, gastos)
       where e.num = extract(month from v_mes)
    loop
      continue when pg_temp.dia(v_mes, 27) > v_hoy;
      insert into public.events (user_id, name, icon, event_date, location, planned_budget, metadata)
      values (v_user, v_ev.nombre || ' ' || extract(year from v_mes), v_ev.icono, pg_temp.dia(v_mes, 20), v_ev.lugar, v_ev.presupuesto, v_seed)
      returning id into v_evento;

      insert into public.movements (user_id, type, amount, category_id, note, occurred_on, account_id, event_id, metadata)
      select v_user, 'egreso', v_ev.gastos[i][3]::numeric, pg_temp.cat(v_ev.gastos[i][1], 'egreso', v_user), v_ev.gastos[i][2],
             pg_temp.dia(v_mes, 18 + i), v_banco, v_evento, v_seed
        from generate_subscripts(v_ev.gastos, 1) as i;

      insert into public.event_tasks (event_id, title, is_done, position) values
        (v_evento, 'Definir presupuesto', true, 0), (v_evento, 'Avisar a todos', true, 1), (v_evento, 'Pagar lo pendiente', true, 2);

      -- Cierre con la función de la app, y luego su fecha real.
      perform public.close_event_and_transfer(v_evento);
      update public.events set closed_at = (pg_temp.dia(v_mes, 27) + time '20:00') at time zone 'America/Guatemala' where id = v_evento;
      update public.movements set accounting_date = pg_temp.dia(v_mes, 27) where event_id = v_evento;
    end loop;
  end loop;

  raise notice 'Listo: historial de % meses cargado.', v_meses;
end;
$$;

-- ---------------------------------------------------------------------
-- Resumen para comprobar: un renglón por mes (corre en el mismo Run).
-- ---------------------------------------------------------------------
select to_char(s.month, 'YYYY-MM') as mes, s.income as ingresos, s.expense as gastos, s.balance as quedo
  from public.vw_monthly_summary s
  join public.profiles p on p.id = s.user_id
 where p.full_name ilike 'sof%'
 order by s.month desc;
