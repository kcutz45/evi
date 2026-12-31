-- =====================================================================
-- 71_ubicacion_precisa.sql — comprobar de cerca que está en el negocio
--
-- PROPÓSITO: Que «En el negocio» quiera decir eso: radio de 5 a 20 metros
--            y poco margen por la señal del teléfono.
-- POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): con 150 m, más hasta 100 m
--            de margen, alguien podía irse y todavía marcar como dentro.
-- REGLAS:
--   1. El margen por la señal es de 10 m como máximo.
--   2. Con una señal de más de 50 m de error no se afirma que está dentro:
--      queda «sin ubicación», con su distancia. Tampoco se le acusa de estar
--      fuera si la señal no alcanza para saberlo.
--   3. El Dueño puede cambiar los metros sin volver a fijar el lugar.
--   4. Marcar nunca se impide (regla 2 del 70).
-- OJO:         vuelve a crear dos funciones del 70. Si se corre el 70 otra
--            vez, hay que correr este después.
-- DEPENDE DE: 66, 70
-- USADO EN:   services/erp/sueldoService.ts, services/erp/jornadaService.ts
-- PROBADO EN: tests/entrada_salida.mjs
-- =====================================================================

alter table public.work_places drop constraint if exists work_places_radius_check;
alter table public.work_places add constraint work_places_radius_check check (radius between 5 and 1000);

create or replace function app.check_place(p_company uuid, p_payload jsonb, out place text, out distance integer)
language plpgsql stable set search_path = '' as $$
declare
  w         public.work_places%rowtype;
  c_num     constant text := '^-?[0-9]{1,6}(\.[0-9]{1,20})?$';
  c_margen  constant integer := 10;   -- metros que se perdonan por la señal
  c_precisa constant integer := 50;   -- con más error no prueba nada
  v_lat     double precision;
  v_lng     double precision;
  v_acc     double precision := 0;
begin
  if coalesce(p_payload->>'lat', '') !~ c_num or coalesce(p_payload->>'lng', '') !~ c_num then
    place := 'sin_ubicacion';
    return;
  end if;
  v_lat := (p_payload->>'lat')::double precision;
  v_lng := (p_payload->>'lng')::double precision;
  if abs(v_lat) > 90 or abs(v_lng) > 180 then
    place := 'sin_ubicacion';
    return;
  end if;
  select * into w from public.work_places where company_id = p_company;
  if w.company_id is null then
    place := 'sin_lugar';
    return;
  end if;
  if coalesce(p_payload->>'accuracy', '') ~ c_num then
    v_acc := greatest((p_payload->>'accuracy')::double precision, 0);
  end if;
  distance := round(2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(v_lat - w.lat) / 2), 2)
    + cos(radians(w.lat)) * cos(radians(v_lat)) * power(sin(radians(v_lng - w.lng) / 2), 2)))));
  place := case
    when v_acc <= c_precisa and distance <= w.radius + least(v_acc, c_margen) then 'dentro'
    when distance <= w.radius + v_acc then 'sin_ubicacion'
    else 'fuera' end;
end;
$$;

-- p_payload = {"lat"?, "lng"?, "radius"}. Sin lat ni lng cambia solo los metros de un lugar ya fijado.
create or replace function public.set_work_place(p_company uuid, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c_num constant text := '^-?[0-9]{1,3}(\.[0-9]{1,20})?$';
begin
  perform app.require_company_owner(p_company);
  -- De 5 a 20; los demás son de la pantalla anterior, mientras quede alguna abierta.
  if coalesce(p_payload->>'radius', '') !~ '^([5-9]|1[0-9]|20|50|100|150|300|500)$' then
    perform app.fail('UBICACION_INVALIDA');
  end if;
  if p_payload->>'lat' is null and p_payload->>'lng' is null then
    update public.work_places set radius = (p_payload->>'radius')::integer, updated_by = auth.uid(), updated_at = now()
     where company_id = p_company;
    if not found then
      perform app.fail('UBICACION_INVALIDA');
    end if;
  else
    if coalesce(p_payload->>'lat', '') !~ c_num or coalesce(p_payload->>'lng', '') !~ c_num
       or abs((p_payload->>'lat')::numeric) > 90 or abs((p_payload->>'lng')::numeric) > 180 then
      perform app.fail('UBICACION_INVALIDA');
    end if;
    insert into public.work_places (company_id, lat, lng, radius)
    values (p_company, (p_payload->>'lat')::double precision, (p_payload->>'lng')::double precision, (p_payload->>'radius')::integer)
    on conflict (company_id) do update set lat = excluded.lat, lng = excluded.lng, radius = excluded.radius, updated_by = auth.uid(), updated_at = now();
  end if;
  perform app.audit(p_company, 'negocio.ubicacion', 'work_places', p_company::text, null,
    jsonb_build_object('radio', p_payload->>'radius', 'movida', p_payload->>'lat' is not null));
end;
$$;

revoke all on function app.check_place(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.set_work_place(uuid, jsonb) from public, anon;
grant execute on function public.set_work_place(uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
