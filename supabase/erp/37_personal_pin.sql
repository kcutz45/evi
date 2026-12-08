-- =====================================================================
-- 37_personal_pin.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Personal de tienda con teléfono y PIN, y permisos sueltos
--            por persona:
--   1. Permisos extra: además de su rol, el Dueño le da a una persona
--      permisos sueltos (anular ventas, cobrar a clientes…). Cuentan en
--      app.has_permission y en app.sees_cash (cierre a ciegas).
--   2. Lista del equipo con teléfono, si es personal con PIN y sus
--      permisos extra.
--   3. Chequeos para la ruta del servidor (/api/erp/personal) que crea la
--      cuenta con teléfono y PIN y cambia el PIN: la ruta usa la llave de
--      servicio, pero ANTES pregunta aquí, con la sesión de quien llama,
--      si es Dueño de la empresa.
--
-- POR QUÉ EXISTE: Decidido con el dueño (7-dic-2026): al cajero y demás
--            personal solo se les pone teléfono y PIN de 6 dígitos (sin
--            correo), un rol y permisos adicionales por persona.
--
-- REGLAS:
--   - La cuenta con PIN la crea solo el servidor; queda marcada en
--     raw_app_meta_data (evi_personal = true, telefono, evi_company = la
--     empresa que la creó). Ese dato no lo puede cambiar el usuario.
--   - Una cuenta de personal pertenece a la empresa que la creó: solo el
--     Dueño de ESA empresa le da roles (add_staff_member) y le cambia el
--     PIN. add_company_member (por correo) ya no acepta cuentas de
--     personal: si no, el Dueño de otra empresa podría sumarla con su
--     correo interno (se arma con el teléfono) y cambiarle el PIN.
--   - Nunca se cambia el PIN de un Dueño ni el propio, y el personal no
--     recibe el rol de Dueño.
--   - Riesgo conocido: el PIN tiene 10^6 combinaciones; lo frena el
--     límite de intentos de Supabase Auth por IP (el login es directo
--     desde el navegador, no pasa por el servidor).
--   - Orden: si se vuelve a correr 09, 35 o 36 después de este, se
--     pierden los permisos extra (falla cerrado) o el teléfono en la
--     lista: volver a correr este al final.
--   - Un permiso extra vale solo mientras la persona tenga algún rol
--     activo en la empresa: al quitarle el acceso, pierde también lo extra.
--   - Lo maneja el Dueño de la empresa (app.require_company_owner, 34).
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 36 (09 has_permission; 35 sees_cash; 36 miembros).
-- USADO EN:   app/api/erp/personal/route.ts, services/erp/miembrosService.ts,
--             services/erp/personalService.ts
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Permisos extra por persona
-- ---------------------------------------------------------------------
create table if not exists public.member_permission_grants (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references public.companies(id),
  user_id         uuid not null references auth.users(id),
  permission_code text not null references public.permissions(code),
  active          boolean not null default true,
  granted_by      uuid default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (company_id, user_id, permission_code)
);

alter table public.member_permission_grants enable row level security;
drop policy if exists member_permission_grants_read on public.member_permission_grants;
-- Cada quien lee los suyos; el Dueño los ve por list_company_members.
create policy member_permission_grants_read on public.member_permission_grants for select to authenticated
  using (user_id = (select auth.uid()));
-- Solo se escribe por RPC (set_member_permission).
revoke all on public.member_permission_grants from anon, authenticated;
grant select on public.member_permission_grants to authenticated;
create index if not exists member_permission_grants_user_idx on public.member_permission_grants (user_id);

-- Ya no se usa (una sola consulta abajo); se borra si quedó de una versión previa.
drop function if exists app.is_active_member(uuid, uuid);

-- Igual que 09, más los permisos extra de la persona.
create or replace function app.has_permission(p_company uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_owner()
      or exists (
           select 1
             from public.company_members m
             join public.role_permissions rp on rp.role_code = m.role_code
            where m.company_id = p_company and m.user_id = (select auth.uid()) and m.active
              and (m.valid_until is null or m.valid_until > now())
              and rp.permission_code = p_permission)
      or exists (
           -- Permiso extra: vale solo con algún rol vigente en la empresa.
           select 1
             from public.member_permission_grants g
             join public.company_members m
               on m.company_id = g.company_id and m.user_id = g.user_id and m.active
              and (m.valid_until is null or m.valid_until > now())
            where g.company_id = p_company and g.user_id = (select auth.uid())
              and g.active and g.permission_code = p_permission);
$$;

-- Igual que 35, más los permisos extra caja.cuadrar o reportes.ver.
create or replace function app.sees_cash(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_owner()
      or exists (
           select 1
             from public.company_members m
             left join public.role_permissions rp
               on rp.role_code = m.role_code and rp.permission_code in ('caja.cuadrar', 'reportes.ver')
            where m.company_id = p_company and m.user_id = (select auth.uid()) and m.active
              and (m.valid_until is null or m.valid_until > now())
              and (m.role_code = 'dueno' or rp.permission_code is not null))
      or exists (
           select 1
             from public.member_permission_grants g
             join public.company_members m
               on m.company_id = g.company_id and m.user_id = g.user_id and m.active
              and (m.valid_until is null or m.valid_until > now())
            where g.company_id = p_company and g.user_id = (select auth.uid())
              and g.active and g.permission_code in ('caja.cuadrar', 'reportes.ver'));
$$;

create or replace function public.set_member_permission(p_company uuid, p_user uuid, p_permission text, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  if p_user is null or p_active is null then
    perform app.fail('DATO_INVALIDO');
  end if;
  if not exists (select 1 from public.permissions where code = p_permission) then
    perform app.fail('PERMISO_INVALIDO', coalesce(p_permission, ''));
  end if;
  if not exists (select 1 from public.company_members where company_id = p_company and user_id = p_user) then
    perform app.fail('MIEMBRO_NO_EXISTE');
  end if;
  insert into public.member_permission_grants (company_id, user_id, permission_code, active)
  values (p_company, p_user, p_permission, p_active)
  on conflict (company_id, user_id, permission_code)
  -- granted_by = el último que lo cambió; la historia queda en la bitácora.
  do update set active = excluded.active, granted_by = auth.uid(), updated_at = now();
  perform app.audit(p_company, case when p_active then 'permiso.dar' else 'permiso.quitar' end,
                    'member_permission_grants', p_user::text, null, jsonb_build_object('permiso', p_permission));
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Lista del equipo (36) con teléfono, personal con PIN y permisos
-- ---------------------------------------------------------------------
create or replace function public.list_company_members(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  return jsonb_build_object(
    'miembros', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', u.id,
               'correo', case when coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true' then null else u.email end,
               'telefono', u.raw_app_meta_data->>'telefono',
               'personal', coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true',
               'nombre', coalesce(p.full_name, ''),
               'soy_yo', u.id = auth.uid(),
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
    -- Cada rol con lo que ya trae: la hoja de permisos extra no los ofrece de nuevo.
    'roles', (select jsonb_agg(jsonb_build_object('codigo', r.code, 'nombre', r.name, 'descripcion', r.description,
                                 'permisos', coalesce((select jsonb_agg(rp.permission_code) from public.role_permissions rp
                                                        where rp.role_code = r.code), '[]'::jsonb))
                                order by r.code)
                from public.roles r
               where r.code <> 'dueno' or app.is_owner()),
    'permisos', (select jsonb_agg(jsonb_build_object('codigo', x.code, 'descripcion', x.description) order by x.code)
                   from public.permissions x));
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Personal con PIN: chequeos para la ruta del servidor y membresía
-- ---------------------------------------------------------------------
-- ¿La cuenta es personal creado por esta empresa?
create or replace function app.is_company_staff(p_company uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
     where u.id = p_user and u.deleted_at is null
       and coalesce(u.raw_app_meta_data->>'evi_personal', '') = 'true'
       and u.raw_app_meta_data->>'evi_company' = p_company::text);
$$;

-- El rol que se le da al personal: existe y no es Dueño.
create or replace function app.require_staff_role(p_role text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_role is null or p_role = 'dueno' or not exists (select 1 from public.roles where code = p_role) then
    perform app.fail('ROL_INVALIDO', coalesce(p_role, ''));
  end if;
end;
$$;

-- Antes de crear la cuenta con PIN: ¿es Dueño de la empresa y el rol vale?
create or replace function public.staff_check_create(p_company uuid, p_role text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  perform app.require_staff_role(p_role);
end;
$$;

-- Antes de cambiar un PIN: Dueño de la empresa que creó la cuenta; nunca
-- el PIN propio ni el de un Dueño.
create or replace function public.staff_check_manage(p_company uuid, p_user uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  if p_user is null or p_user = auth.uid() then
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

-- Dar un rol al personal recién creado (o reactivarlo). La llama la ruta
-- con la sesión del Dueño, después de crear la cuenta.
create or replace function public.add_staff_member(p_company uuid, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  perform app.require_staff_role(p_role);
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
-- 4. Agregar por correo (36), ahora sin cuentas de personal
-- ---------------------------------------------------------------------
create or replace function public.add_company_member(p_company uuid, p_email text, p_role text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_user  uuid;
begin
  perform app.require_company_owner(p_company);
  if not exists (select 1 from public.roles where code = p_role) then
    perform app.fail('ROL_INVALIDO', coalesce(p_role, ''));
  end if;
  if p_role = 'dueno' and not app.is_owner() then
    perform app.fail('SOLO_DUENO_GENERAL');
  end if;
  -- Solo cuentas con correo confirmado, vigentes y que NO sean personal
  -- con PIN (esas se manejan solo desde la empresa que las creó).
  select id into v_user from auth.users
   where lower(email) = v_email and email_confirmed_at is not null and deleted_at is null
     and (banned_until is null or banned_until < now())
     and coalesce(raw_app_meta_data->>'evi_personal', '') <> 'true'
   order by created_at desc limit 1;
  if v_user is null then
    perform app.fail('USUARIO_NO_EXISTE', v_email);
  end if;
  insert into public.company_members (company_id, user_id, role_code, active)
  values (p_company, v_user, p_role, true)
  on conflict (company_id, user_id, role_code)
  do update set active = true, valid_until = null, updated_at = now();
  perform app.audit(p_company, 'miembro.agregar', 'company_members', v_user::text, null,
                    jsonb_build_object('rol', p_role, 'correo', v_email));
  return v_user;
end;
$$;

revoke all on function app.is_company_staff(uuid, uuid) from public, anon, authenticated;
revoke all on function app.require_staff_role(text) from public, anon, authenticated;
revoke execute on function public.set_member_permission(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.set_member_permission(uuid, uuid, text, boolean) to authenticated;
revoke execute on function public.staff_check_create(uuid, text) from public, anon;
grant execute on function public.staff_check_create(uuid, text) to authenticated;
revoke execute on function public.staff_check_manage(uuid, uuid) from public, anon;
grant execute on function public.staff_check_manage(uuid, uuid) to authenticated;
revoke execute on function public.add_staff_member(uuid, uuid, text) from public, anon;
grant execute on function public.add_staff_member(uuid, uuid, text) to authenticated;
revoke execute on function public.add_company_member(uuid, text, text) from public, anon;
grant execute on function public.add_company_member(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
