-- =====================================================================
-- 47_gerentes.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Que el dueño general controle a los gerentes de todas las
--            empresas, y que cada gerente maneje a SU equipo:
--   1. Permiso nuevo «equipo.manejar» (Dueño y Gerente).
--   2. El Gerente agrega gente, da roles, permisos y PIN en su empresa.
--   3. owner_managers(): todas las empresas con sus gerentes, si están
--      activos y cuándo entraron por última vez (solo el dueño general).
--   4. login_account_status(): después de un intento fallido, dice si lo
--      que está mal es el correo (o teléfono) o la contraseña (o PIN).
--
-- POR QUÉ EXISTE: Pedido del dueño (24-dic-2026) para la muestra con
--            farmacia y abarrotería: él controla a los gerentes y ellos
--            le dan permisos a los demás. Es UNA base con las empresas
--            aisladas por RLS: cada gerente ve solo la suya.
--
-- REGLAS:
--   - Quien no es Dueño de la empresa nunca maneja a un Dueño, a otro
--     Gerente ni a sí mismo; no da los roles Dueño ni Gerente; no da
--     «equipo.manejar», ni un rol o permiso que él mismo no tenga, y no
--     maneja a quien puede algo que él no puede.
--   - Límites de fiado, combos y anular pagos siguen siendo del Dueño.
--   - Riesgo aceptado por el dueño: login_account_status deja saber si un
--     correo o teléfono tiene cuenta. Se frena con un tope por conexión y
--     otro general; pasado el tope, la app muestra el mensaje de siempre.
--   - Si se vuelve a correr 36 o 37 después de este, el Gerente pierde el
--     manejo del equipo (falla cerrado): volver a correr este.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 37 (reemplaza funciones de 36 y 37).
-- USADO EN:   services/erp/miembrosService.ts, personalServidor.ts,
--             gerentesService.ts, services/authService.ts
-- =====================================================================

insert into public.permissions (code, description) values
  ('equipo.manejar', 'Agregar gente al equipo y darle permisos')
on conflict (code) do nothing;
insert into public.role_permissions (role_code, permission_code) values
  ('dueno', 'equipo.manejar'), ('gerente', 'equipo.manejar')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 1. Quién maneja a quién
-- ---------------------------------------------------------------------
create or replace function app.require_team_manager(p_company uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not (app.is_company_owner(p_company) or app.has_permission(p_company, 'equipo.manejar')) then
    perform app.fail('SIN_PERMISO', 'equipo.manejar');
  end if;
end;
$$;

-- ¿Quien llama puede dar o quitar este rol? El Dueño, todos (el rol Dueño
-- se revisa aparte); los demás, solo roles que no pueden más que ellos.
create or replace function app.can_give_role(p_company uuid, p_role text)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_company_owner(p_company) or (
    p_role not in ('dueno', 'gerente') and not exists (
      select 1 from public.role_permissions rp
       where rp.role_code = p_role and not app.has_permission(p_company, rp.permission_code)));
$$;

create or replace function app.can_give_permission(p_company uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_company_owner(p_company)
      or (p_permission <> 'equipo.manejar' and app.has_permission(p_company, p_permission));
$$;

create or replace function app.can_manage_member(p_company uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_company_owner(p_company) or (
    p_user is distinct from (select auth.uid())
    and not exists (select 1 from public.user_profiles where id = p_user and is_owner)
    -- Todos sus roles (aunque estén quitados) tienen que ser de los que puede dar.
    and not exists (select 1 from public.company_members m
                     where m.company_id = p_company and m.user_id = p_user
                       and not app.can_give_role(p_company, m.role_code))
    and not exists (select 1 from public.member_permission_grants g
                     where g.company_id = p_company and g.user_id = p_user and g.active
                       and not app.can_give_permission(p_company, g.permission_code)));
$$;

create or replace function app.require_manage_member(p_company uuid, p_user uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_team_manager(p_company);
  if p_user is null then
    perform app.fail('DATO_INVALIDO');
  end if;
  if not app.can_manage_member(p_company, p_user) then
    perform app.fail('SOLO_DUENO_EQUIPO');
  end if;
end;
$$;

create or replace function app.require_give_role(p_company uuid, p_role text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_team_manager(p_company);
  if p_role is null or not exists (select 1 from public.roles where code = p_role) then
    perform app.fail('ROL_INVALIDO', coalesce(p_role, ''));
  end if;
  if p_role = 'dueno' and not app.is_owner() then
    perform app.fail('SOLO_DUENO_GENERAL');
  end if;
  if not app.can_give_role(p_company, p_role) then
    perform app.fail('SOLO_DUENO_EQUIPO');
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Las funciones del equipo (36 y 37), ahora también para el Gerente
-- ---------------------------------------------------------------------
create or replace function public.set_member_permission(p_company uuid, p_user uuid, p_permission text, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_manage_member(p_company, p_user);
  if p_active is null then
    perform app.fail('DATO_INVALIDO');
  end if;
  if not exists (select 1 from public.permissions where code = p_permission) then
    perform app.fail('PERMISO_INVALIDO', coalesce(p_permission, ''));
  end if;
  if not app.can_give_permission(p_company, p_permission) then
    perform app.fail('SOLO_DUENO_EQUIPO');
  end if;
  if not exists (select 1 from public.company_members where company_id = p_company and user_id = p_user) then
    perform app.fail('MIEMBRO_NO_EXISTE');
  end if;
  insert into public.member_permission_grants (company_id, user_id, permission_code, active)
  values (p_company, p_user, p_permission, p_active)
  on conflict (company_id, user_id, permission_code)
  do update set active = excluded.active, granted_by = auth.uid(), updated_at = now();
  perform app.audit(p_company, case when p_active then 'permiso.dar' else 'permiso.quitar' end,
                    'member_permission_grants', p_user::text, null, jsonb_build_object('permiso', p_permission));
end;
$$;

create or replace function public.list_company_members(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_team_manager(p_company);
  return jsonb_build_object(
    'miembros', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', u.id,
               'correo', case when coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true' then null else u.email end,
               'telefono', u.raw_app_meta_data->>'telefono',
               'personal', coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true',
               'nombre', coalesce(p.full_name, ''),
               'soy_yo', u.id = auth.uid(),
               'editable', app.can_manage_member(p_company, u.id),
               'roles', (select jsonb_agg(jsonb_build_object(
                                  'rol', m.role_code, 'activo', m.active, 'hasta', m.valid_until)
                                order by m.role_code)
                           from public.company_members m
                          where m.company_id = p_company and m.user_id = u.id),
               'permisos_extra', coalesce((select jsonb_agg(g.permission_code order by g.permission_code)
                                            from public.member_permission_grants g
                                           where g.company_id = p_company and g.user_id = u.id and g.active), '[]'::jsonb))
             order by lower(coalesce(nullif(p.full_name, ''), u.email)))
        from auth.users u
        left join public.user_profiles p on p.id = u.id
       where u.id in (select m.user_id from public.company_members m where m.company_id = p_company)), '[]'::jsonb),
    'roles', (select jsonb_agg(jsonb_build_object('codigo', r.code, 'nombre', r.name, 'descripcion', r.description,
                                 'permisos', coalesce((select jsonb_agg(rp.permission_code) from public.role_permissions rp
                                                        where rp.role_code = r.code), '[]'::jsonb))
                                order by r.code)
                from public.roles r
               where (r.code <> 'dueno' or app.is_owner()) and app.can_give_role(p_company, r.code)),
    'permisos', (select jsonb_agg(jsonb_build_object('codigo', x.code, 'descripcion', x.description) order by x.code)
                   from public.permissions x where app.can_give_permission(p_company, x.code)));
end;
$$;

create or replace function public.add_company_member(p_company uuid, p_email text, p_role text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_user  uuid;
begin
  perform app.require_give_role(p_company, p_role);
  select id into v_user from auth.users
   where lower(email) = v_email and email_confirmed_at is not null and deleted_at is null
     and (banned_until is null or banned_until < now())
     and coalesce(raw_app_meta_data->>'evi_personal', '') <> 'true'
   order by created_at desc limit 1;
  if v_user is null then
    perform app.fail('USUARIO_NO_EXISTE', v_email);
  end if;
  perform app.require_manage_member(p_company, v_user);
  insert into public.company_members (company_id, user_id, role_code, active)
  values (p_company, v_user, p_role, true)
  on conflict (company_id, user_id, role_code)
  do update set active = true, valid_until = null, updated_at = now();
  perform app.audit(p_company, 'miembro.agregar', 'company_members', v_user::text, null,
                    jsonb_build_object('rol', p_role, 'correo', v_email));
  return v_user;
end;
$$;

create or replace function public.set_company_member_active(p_company uuid, p_user uuid, p_role text, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_give_role(p_company, p_role);
  perform app.require_manage_member(p_company, p_user);
  if p_active is null then
    perform app.fail('DATO_INVALIDO');
  end if;
  if p_role = 'dueno' and p_user = auth.uid() and not p_active then
    perform app.fail('NO_PODES_QUITARTE_DUENO');
  end if;
  update public.company_members
     set active = p_active, valid_until = case when p_active then null else valid_until end, updated_at = now()
   where company_id = p_company and user_id = p_user and role_code = p_role;
  if not found then
    perform app.fail('MIEMBRO_NO_EXISTE');
  end if;
  perform app.audit(p_company, case when p_active then 'miembro.activar' else 'miembro.desactivar' end,
                    'company_members', p_user::text, null, jsonb_build_object('rol', p_role));
end;
$$;

create or replace function public.staff_check_create(p_company uuid, p_role text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_staff_role(p_role);
  perform app.require_give_role(p_company, p_role);
end;
$$;

create or replace function public.staff_check_manage(p_company uuid, p_user uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_manage_member(p_company, p_user);
  if p_user = auth.uid() then
    perform app.fail('DATO_INVALIDO');
  end if;
  if not app.is_company_staff(p_company, p_user) then
    perform app.fail('NO_ES_PERSONAL');
  end if;
  if exists (select 1 from public.company_members where user_id = p_user and role_code = 'dueno')
     or exists (select 1 from public.user_profiles where id = p_user and is_owner) then
    perform app.fail('SOLO_DUENO_GENERAL');
  end if;
end;
$$;

create or replace function public.add_staff_member(p_company uuid, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_staff_role(p_role);
  perform app.require_give_role(p_company, p_role);
  perform app.require_manage_member(p_company, p_user);
  if not app.is_company_staff(p_company, p_user) then
    perform app.fail('NO_ES_PERSONAL');
  end if;
  insert into public.company_members (company_id, user_id, role_code, active)
  values (p_company, p_user, p_role, true)
  on conflict (company_id, user_id, role_code)
  do update set active = true, valid_until = null, updated_at = now();
  perform app.audit(p_company, 'miembro.agregar', 'company_members', p_user::text, null,
                    jsonb_build_object('rol', p_role, 'personal', true));
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Todos los gerentes, para el dueño general
-- ---------------------------------------------------------------------
create or replace function public.owner_managers()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_owner();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', c.id, 'nombre', c.name, 'rubro', c.business_line,
             'equipo', (select count(distinct m.user_id) from public.company_members m
                         where m.company_id = c.id and m.active and m.role_code not in ('dueno', 'gerente')
                           and (m.valid_until is null or m.valid_until > now())),
             'gerentes', coalesce((
               select jsonb_agg(jsonb_build_object(
                        'user_id', u.id, 'nombre', coalesce(p.full_name, ''),
                        'personal', coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true',
                        'telefono', u.raw_app_meta_data->>'telefono',
                        'correo', case when coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true'
                                       then null else u.email end,
                        'activo', m.active and (m.valid_until is null or m.valid_until > now()),
                        'ultima_entrada', u.last_sign_in_at)
                      order by m.active desc, lower(coalesce(nullif(p.full_name, ''), u.email)))
                 from public.company_members m
                 join auth.users u on u.id = m.user_id
                 left join public.user_profiles p on p.id = u.id
                where m.company_id = c.id and m.role_code = 'gerente'), '[]'::jsonb))
           order by c.name)
      from public.companies c where c.active), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------
-- 4. ¿Qué dato falló al entrar? Se llama SOLO después de un intento que
--    Supabase Auth ya rechazó.
-- ---------------------------------------------------------------------
create table if not exists app.login_checks (
  id  bigint generated always as identity primary key,
  ip  text not null,
  at  timestamptz not null default now()
);
create index if not exists login_checks_at_idx on app.login_checks (at);
alter table app.login_checks enable row level security;
revoke all on app.login_checks from public, anon, authenticated;

create or replace function public.login_account_status(p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  c_ventana constant interval := interval '15 minutes';
  c_por_ip  constant int := 12;
  c_total   constant int := 400;
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  -- cf-connecting-ip lo pone el borde de Supabase; x-forwarded-for se puede inventar.
  v_ip      text := left(coalesce(v_headers->>'cf-connecting-ip', v_headers->>'x-forwarded-for', 'sin-ip'), 100);
begin
  delete from app.login_checks where at < now() - c_ventana;
  if (select count(*) from app.login_checks where ip = v_ip) >= c_por_ip
     or (select count(*) from app.login_checks) >= c_total then
    return 'limite';
  end if;
  insert into app.login_checks (ip) values (v_ip);
  return case when exists (select 1 from auth.users
                            where email = lower(btrim(coalesce(p_email, ''))) and deleted_at is null)
              then 'existe' else 'no_existe' end;
end;
$$;

revoke all on function app.require_team_manager(uuid) from public, anon, authenticated;
revoke all on function app.can_give_role(uuid, text) from public, anon, authenticated;
revoke all on function app.can_give_permission(uuid, text) from public, anon, authenticated;
revoke all on function app.can_manage_member(uuid, uuid) from public, anon, authenticated;
revoke all on function app.require_manage_member(uuid, uuid) from public, anon, authenticated;
revoke all on function app.require_give_role(uuid, text) from public, anon, authenticated;
revoke execute on function public.owner_managers() from public, anon;
grant execute on function public.owner_managers() to authenticated;
revoke execute on function public.login_account_status(text) from public;
grant execute on function public.login_account_status(text) to anon, authenticated;

notify pgrst, 'reload schema';
