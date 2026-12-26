-- =====================================================================
-- 48_registro.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Que un cliente se registre solo y empiece a trabajar:
--   1. register_my_company(): quien ya confirmó su correo crea SU
--      empresa y queda como Dueño de ella (de ninguna otra).
--   2. El Dueño de una empresa manda en la suya: sin tope de descuento,
--      pagos ni mermas, decide sus autorizaciones, cambia los límites
--      del Gerente y cierra el mes. Antes solo podía el dueño general.
--   3. getting_started(): qué pasos de la guía de inicio ya se hicieron.
--
-- POR QUÉ EXISTE: Pedido del dueño (24-dic-2026): no tener que crear él
--            cada cuenta de cliente. app.limit_value daba tope 0 a un
--            Dueño que no fuera el general: no podía ni pagar una factura.
--
-- REGLAS:
--   - Una empresa por registro. Personal con PIN y el dueño general no
--     usan esta puerta (el general tiene create_company).
--   - Tope de empresas nuevas por día entre todos, contra abuso.
--   - Un Dueño de empresa NO es dueño general: no ve otras empresas, ni
--     owner_managers, ni nombra a otro Dueño.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 47.
-- USADO EN:   services/erp/empresaService.ts, services/erp/guiaService.ts
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. El Dueño de la empresa, sin topes en la suya
-- ---------------------------------------------------------------------
create or replace function app.limit_value(p_company uuid, p_key text, p_user uuid default auth.uid())
returns numeric language sql stable security definer set search_path = '' as $$
  select case
    when coalesce((select is_owner from public.user_profiles where id = p_user), false)
      or exists (select 1 from public.company_members d
                  where d.company_id = p_company and d.user_id = p_user and d.active and d.role_code = 'dueno'
                    and (d.valid_until is null or d.valid_until > now())) then null
    else coalesce((
      select max(rl.value)
        from public.role_limits rl
        join public.company_members m
          on m.company_id = rl.company_id and m.role_code = rl.role_code
       where rl.company_id = p_company and rl.limit_key = p_key
         and m.user_id = p_user and m.active
         and (m.valid_until is null or m.valid_until > now())), 0)
  end;
$$;

create or replace function public.decide_approval(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_row  public.approval_requests%rowtype;
  v_self boolean;
begin
  select * into v_row from public.approval_requests where id = p_id for update;
  if v_row.id is null or v_row.status <> 'pendiente' then
    perform app.fail('AUTORIZACION_NO_PENDIENTE');
  end if;
  perform app.require_permission(v_row.company_id, 'autorizacion.decidir');
  v_self := v_row.requested_by = auth.uid();
  if v_self and not app.is_company_owner(v_row.company_id) then
    perform app.fail('NO_PUEDE_AUTORIZARSE');
  end if;
  if p_approve and not app.within_limit(v_row.company_id, v_row.kind, v_row.amount, v_row.percent) then
    perform app.fail('FUERA_DE_TU_LIMITE', 'esta autorización le toca al Dueño');
  end if;
  update public.approval_requests
     set status = case when p_approve then 'aprobada' else 'rechazada' end,
         decided_by = auth.uid(), decided_at = now(), decision_note = p_note, self_approved = v_self
   where id = p_id;
  perform app.audit(v_row.company_id, 'autorizacion.decidir', 'approval_requests', p_id::text,
                    jsonb_build_object('status', 'pendiente'),
                    jsonb_build_object('status', case when p_approve then 'aprobada' else 'rechazada' end), p_note);
end;
$$;

create or replace function public.set_role_limit(p_company uuid, p_role text, p_key text, p_value numeric, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old numeric;
begin
  perform app.require_company_owner(p_company);
  if coalesce(trim(p_reason), '') = '' then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  select value into v_old from public.role_limits where company_id = p_company and role_code = p_role and limit_key = p_key;
  insert into public.role_limits (company_id, role_code, limit_key, value)
  values (p_company, p_role, p_key, p_value)
  on conflict (company_id, role_code, limit_key)
  do update set value = excluded.value, updated_by = auth.uid(), updated_at = now();
  perform app.audit(p_company, 'limite.cambiar', 'role_limits', p_role || '.' || p_key,
                    jsonb_build_object('valor', v_old), jsonb_build_object('valor', p_value), p_reason);
end;
$$;

create or replace function public.close_period(p_company uuid, p_year smallint, p_month smallint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  insert into public.periods (company_id, year, month, status, closed_by, closed_at)
  values (p_company, p_year, p_month, 'cerrado', auth.uid(), now())
  on conflict (company_id, year, month)
  do update set status = 'cerrado', closed_by = auth.uid(), closed_at = now();
  perform app.audit(p_company, 'periodo.cerrar', 'periods', p_year || '-' || p_month);
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Registro de la empresa propia
-- ---------------------------------------------------------------------
create or replace function app.free_company_code()
returns text language plpgsql volatile set search_path = '' as $$
declare
  v_code text;
begin
  loop
    v_code := 'C' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
    exit when not exists (select 1 from public.companies where code = v_code);
  end loop;
  return v_code;
end;
$$;

create or replace function public.register_my_company(p_name text, p_business_line text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  c_por_dia constant int := 40;
  v_user  uuid := auth.uid();
  v_id    uuid;
  v_auth  record;
begin
  if v_user is null then
    perform app.fail('SIN_SESION');
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 80
     or coalesce(p_business_line, '') not in ('abarroteria', 'granos', 'calzado', 'farmacia', 'otro') then
    perform app.fail('DATO_INVALIDO');
  end if;
  select u.email_confirmed_at, coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true' as personal
    into v_auth from auth.users u where u.id = v_user;
  if v_auth.personal then
    perform app.fail('CUENTA_DE_PERSONAL');
  end if;
  if v_auth.email_confirmed_at is null then
    perform app.fail('CORREO_SIN_CONFIRMAR');
  end if;
  -- Uno a la vez: dos toques seguidos no crean dos empresas ni pasan el tope.
  perform pg_advisory_xact_lock(hashtext('evi.register_my_company'));
  if app.is_owner() or exists (select 1 from public.company_members where user_id = v_user and role_code = 'dueno') then
    perform app.fail('YA_TIENE_EMPRESA');
  end if;
  if (select count(*) from public.companies where created_at > now() - interval '1 day') >= c_por_dia then
    perform app.fail('REGISTRO_LIMITE');
  end if;
  insert into public.companies (code, name, nit, business_line)
  values (app.free_company_code(), btrim(p_name), 'CF', p_business_line)
  returning id into v_id;
  perform app.bootstrap_company(v_id, p_business_line);
  insert into public.company_members (company_id, user_id, role_code) values (v_id, v_user, 'dueno');
  perform app.audit(v_id, 'empresa.registrar', 'companies', v_id::text, null,
                    jsonb_build_object('name', btrim(p_name), 'rubro', p_business_line));
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Avance de la guía de inicio
-- ---------------------------------------------------------------------
create or replace function public.getting_started(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  return jsonb_build_object(
    'productos',  exists (select 1 from public.products where company_id = p_company),
    'inventario', exists (select 1 from public.stock_moves where company_id = p_company),
    'caja',       exists (select 1 from public.cash_sessions where company_id = p_company),
    'venta',      exists (select 1 from public.sales where company_id = p_company and status = 'confirmada'),
    'equipo',     exists (select 1 from public.company_members m
                           where m.company_id = p_company and m.active and m.role_code <> 'dueno'));
end;
$$;

revoke all on function app.free_company_code() from public, anon, authenticated;
revoke execute on function public.register_my_company(text, text) from public, anon;
grant execute on function public.register_my_company(text, text) to authenticated;
revoke execute on function public.getting_started(uuid) from public, anon;
grant execute on function public.getting_started(uuid) to authenticated;

notify pgrst, 'reload schema';
