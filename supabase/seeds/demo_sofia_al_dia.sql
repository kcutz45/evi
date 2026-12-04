
/*
   demo_sofia_al_dia.sql — EVI · GASTOS DIARIOS HASTA HOY
   ---------------------------------------------------------------------
   PROPÓSITO: Llenar día por día los últimos 90 días (hasta HOY) en la
              cuenta de Sofía: cafés, almuerzos, bus, tienda, pedidos,
              ventas de los viernes y el cajero cada dos semanas. Además, un
              evento ACTIVO de Navidad con gastos pendientes y cuentas
              divididas recientes sin cobrar.

   SE SUMA a demo_sofia.sql y demo_sofia_historial.sql (también funciona
   solo). No toca lo que Sofía registró a mano.

   CÓMO SE USA: SQL Editor de Supabase → pegar todo → Run. Cambiá v_correo
   si hace falta. Se puede correr cada semana para ponerse al día: borra
   lo que creó antes (metadata.seed = 'sofia-al-dia') y lo vuelve a crear
   hasta la fecha de hoy. Para un mismo día siempre genera lo mismo.
*/

-- Número entre 0 y 1 que siempre da lo mismo para el mismo texto.
create or replace function pg_temp.azar(p_texto text) returns numeric
language sql immutable as $$
  select (abs(hashtext(p_texto)::bigint) % 10000) / 10000.0
$$;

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
  v_dias    int  := 90;                   -- ← cuántos días hacia atrás
  v_user    uuid;
  v_seed    jsonb := '{"seed": "sofia-al-dia"}';
  v_hoy     date := public.gt_today();
  v_efectivo uuid; v_banco uuid; v_digital uuid;
  v_evento  uuid;
  v_mov     uuid;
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
  perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);

  -- ------------------------------------------------------------------
  -- 1. Limpieza de la corrida anterior (solo lo de este script)
  -- ------------------------------------------------------------------
  delete from public.movements where user_id = v_user and metadata @> v_seed;
  delete from public.events    where user_id = v_user and metadata @> v_seed;
  delete from public.account_transfers where user_id = v_user and note like '[dia]%';

  -- ------------------------------------------------------------------
  -- 2. Cuentas de Sofía, por tipo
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
  -- 3. Gastos del día a día. dias: 'h' = lunes a viernes, 'f' = fin de
  --    semana, 't' = todos. prob = chance de que pase ese día.
  -- ------------------------------------------------------------------
  insert into public.movements (user_id, type, amount, category_id, note, occurred_on, account_id, metadata)
  select v_user, g.tipo,
         round(g.base * (1 + g.vari * (pg_temp.azar(d::text || g.nota) - 0.5) * 2), 2),
         pg_temp.cat(g.cat, g.tipo, v_user), g.nota, d,
         case g.cuenta when 'b' then v_banco when 'e' then v_efectivo else v_digital end, v_seed
    from generate_series(v_hoy - (v_dias - 1), v_hoy, interval '1 day') as s(dia)
    cross join lateral (select s.dia::date as d) as fecha
    cross join (values
      ('egreso',   18.00, 0.30, 'Comida',     'Café',                 'e', 't', 0.55),
      ('egreso',   45.00, 0.30, 'Comida',     'Almuerzo',             'e', 'h', 0.60),
      ('egreso',    8.00, 0.00, 'Transporte', 'Bus',                  'e', 'h', 0.55),
      ('egreso',   15.00, 0.40, 'Comida',     'Refacción',            'e', 'h', 0.35),
      ('egreso',   25.00, 0.50, 'Despensa',   'Tienda de la esquina', 'e', 't', 0.35),
      ('egreso',   32.00, 0.40, 'Transporte', 'Uber',                 'd', 't', 0.15),
      ('egreso',   90.00, 0.30, 'Comida',     'Pedido a domicilio',   'd', 'f', 0.35),
      ('egreso',  150.00, 0.40, 'Salidas',    'Salida del fin',       'b', 'f', 0.25),
      ('egreso',  180.00, 0.30, 'Despensa',   'Mercado del sábado',   'e', 'f', 0.40)
    ) as g(tipo, base, vari, cat, nota, cuenta, dias, prob)
   where pg_temp.azar('p' || d::text || g.nota) < g.prob
     and (g.dias = 't'
          or (g.dias = 'h' and extract(isodow from d) < 6)
          or (g.dias = 'f' and extract(isodow from d) >= 6));

  -- Ventas de pulseras: viernes de por medio.
  insert into public.movements (user_id, type, amount, category_id, note, occurred_on, account_id, metadata)
  select v_user, 'ingreso', round(120 + pg_temp.azar('venta' || d::text) * 90, 2), pg_temp.cat('Ventas', 'ingreso', v_user),
         'Venta de pulseras', d, v_efectivo, v_seed
    from generate_series(v_hoy - (v_dias - 1), v_hoy, interval '1 day') as s(dia)
    cross join lateral (select s.dia::date as d) as fecha
   where extract(isodow from d) = 5 and (extract(week from d)::int % 2) = 0;

  -- Salario: solo en los meses que todavía no lo tienen (así no se
  -- duplica si ya corriste demo_sofia_historial.sql o lo registraste).
  insert into public.movements (user_id, type, amount, category_id, note, occurred_on, account_id, metadata)
  select v_user, 'ingreso', 5250, pg_temp.cat('Salario', 'ingreso', v_user), 'Salario', m.mes::date, v_banco, v_seed
    from generate_series(date_trunc('month', v_hoy - (v_dias - 1)), v_hoy, interval '1 month') as m(mes)
   where not exists (
     select 1 from public.movements x
      where x.user_id = v_user and x.type = 'ingreso' and x.note in ('Salario', 'Salario agosto')
        and date_trunc('month', x.occurred_on) = m.mes);

  -- Cajero un lunes sí y otro no: así el efectivo alcanza para el día a día.
  if v_banco <> v_efectivo then
    insert into public.account_transfers (user_id, from_account_id, to_account_id, amount, occurred_on, note)
    select v_user, v_banco, v_efectivo, 400, s.dia::date, '[dia] Cajero'
      from generate_series(v_hoy - (v_dias - 1), v_hoy, interval '1 day') as s(dia)
     where extract(isodow from s.dia) = 1 and (extract(week from s.dia)::int % 2) = 1;
  end if;

  -- ------------------------------------------------------------------
  -- 4. Evento ACTIVO: Cena de Navidad, con gastos pendientes y tareas
  -- ------------------------------------------------------------------
  insert into public.events (user_id, name, icon, event_date, location, planned_budget, metadata)
  values (v_user, 'Cena de Navidad', 'gift',
          make_date(extract(year from v_hoy)::int, 12, 24) + case when v_hoy > make_date(extract(year from v_hoy)::int, 12, 24) then 365 else 0 end,
          'Casa de mis papás', 1800, v_seed)
  returning id into v_evento;

  insert into public.movements (user_id, type, amount, category_id, note, occurred_on, account_id, event_id, metadata)
  select v_user, 'egreso', g.monto, pg_temp.cat(g.cat, 'egreso', v_user), g.nota, v_hoy - g.hace,
         case g.cuenta when 'b' then v_banco else v_efectivo end, v_evento, v_seed
    from (values
      (450.00, 'Comida',   'Pavo encargado',        3, 'b'),
      (220.00, 'Otros',    'Adornos navideños',     8, 'e'),
      (600.00, 'Regalos',  'Regalos del intercambio', 1, 'b')
    ) as g(monto, cat, nota, hace, cuenta);

  insert into public.event_tasks (event_id, title, is_done, position) values
    (v_evento, 'Encargar el pavo', true, 0),
    (v_evento, 'Comprar adornos', true, 1),
    (v_evento, 'Comprar regalos del intercambio', true, 2),
    (v_evento, 'Hacer el ponche', false, 3),
    (v_evento, 'Confirmar quién llega', false, 4),
    (v_evento, 'Comprar cohetes', false, 5);

  -- ------------------------------------------------------------------
  -- 5. Cuentas divididas recientes (todavía sin cobrar)
  -- ------------------------------------------------------------------
  v_mov := public.create_split_expense(85, pg_temp.cat('Comida', 'egreso', v_user), null, 'Pizza con la U',
    '[{"name":"Cris","amount":85},{"name":"Ana","amount":85}]', v_efectivo);
  update public.movements set occurred_on = v_hoy - 2, metadata = v_seed where id = v_mov;

  v_mov := public.create_split_expense(120, pg_temp.cat('Salidas', 'egreso', v_user), null, 'Boliche del viernes',
    '[{"name":"Luis","amount":120}]', v_banco);
  update public.movements set occurred_on = v_hoy - 6, metadata = v_seed where id = v_mov;

  raise notice 'Listo: datos diarios hasta %.', v_hoy;
end;
$$;

-- Resumen: los últimos 4 meses (corre en el mismo Run).
select to_char(s.month, 'YYYY-MM') as mes, s.income as ingresos, s.expense as gastos, s.balance as quedo
  from public.vw_monthly_summary s
  join public.profiles p on p.id = s.user_id
 where p.full_name ilike 'sof%'
 order by s.month desc
 limit 4;
