-- =====================================================================
-- 36_miembros.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Que el Dueño de la empresa maneje a su equipo desde la app
--            (pantalla /miembros): ver quién entra, agregar a alguien por
--            su correo con un rol (cajero, vendedor, bodeguero…) y
--            desactivar o reactivar un rol.
--
-- POR QUÉ EXISTE: Hasta aquí solo existía set_member (11), que exige el
--            dueño general y el id del usuario: para sumar un cajero había
--            que correr SQL. Pendiente «miembros» de docs/ERP_PROGRESO.md.
--
-- REGLAS:
--   - Maneja el equipo el Dueño de la empresa (app.is_company_owner).
--   - La persona primero crea su cuenta en /registro con su correo y su
--     contraseña; el Dueño nunca la escribe. Aquí solo se busca por correo.
--   - El rol «dueno» solo lo da o quita el dueño general (app.is_owner).
--   - Nadie se quita a sí mismo el rol de Dueño (no deja la empresa sin dueño
--     por un toque).
--   - Nada se borra: se desactiva (queda en la bitácora). El cambio aplica
--     de inmediato (los permisos leen company_members en cada llamada).
--     Si un cajero desactivado deja un turno abierto, lo cierra el Dueño.
--   - Riesgo conocido: un Dueño de empresa puede probar si un correo tiene
--     cuenta en EVI (USUARIO_NO_EXISTE). Se acepta: solo lo puede el Dueño.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 (company_members, roles), 09 (app.fail, app.audit),
--             31 (app.is_company_owner), 34 (app.require_company_owner).
-- USADO EN:   services/erp/miembrosService.ts
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Lista del equipo y roles que se pueden dar
-- ---------------------------------------------------------------------
create or replace function public.list_company_members(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  return jsonb_build_object(
    'miembros', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', u.id, 'correo', u.email, 'nombre', coalesce(p.full_name, ''),
               'soy_yo', u.id = auth.uid(),
               'roles', (select jsonb_agg(jsonb_build_object(
                                  'rol', m.role_code, 'activo', m.active, 'hasta', m.valid_until)
                                order by m.role_code)
                           from public.company_members m
                          where m.company_id = p_company and m.user_id = u.id))
             order by lower(coalesce(nullif(p.full_name, ''), u.email)))
        from auth.users u
        left join public.user_profiles p on p.id = u.id
       where u.id in (select m.user_id from public.company_members m where m.company_id = p_company)), '[]'::jsonb),
    'roles', (select jsonb_agg(jsonb_build_object('codigo', r.code, 'nombre', r.name, 'descripcion', r.description)
                                order by r.code)
                from public.roles r
               where r.code <> 'dueno' or app.is_owner()));
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Agregar por correo (o reactivar si ya tenía ese rol)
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
  -- Solo cuentas con el correo confirmado, vigentes: si no, alguien podría
  -- registrar el correo de otra persona y quedarse con su rol.
  select id into v_user from auth.users
   where lower(email) = v_email and email_confirmed_at is not null and deleted_at is null
     and (banned_until is null or banned_until < now())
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

-- ---------------------------------------------------------------------
-- 3. Desactivar o reactivar un rol
-- ---------------------------------------------------------------------
create or replace function public.set_company_member_active(p_company uuid, p_user uuid, p_role text, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_company_owner(p_company);
  if p_active is null or p_user is null then
    perform app.fail('DATO_INVALIDO');
  end if;
  if p_role = 'dueno' and not app.is_owner() then
    perform app.fail('SOLO_DUENO_GENERAL');
  end if;
  if p_role = 'dueno' and p_user = auth.uid() and not coalesce(p_active, false) then
    perform app.fail('NO_PODES_QUITARTE_DUENO');
  end if;
  update public.company_members
     -- Reactivar quita el vencimiento: si no, un rol temporal vencido se
     -- vería activo y la persona seguiría sin poder entrar.
     set active = p_active, valid_until = case when p_active then null else valid_until end, updated_at = now()
   where company_id = p_company and user_id = p_user and role_code = p_role;
  if not found then
    perform app.fail('MIEMBRO_NO_EXISTE');
  end if;
  perform app.audit(p_company, case when p_active then 'miembro.activar' else 'miembro.desactivar' end,
                    'company_members', p_user::text, null, jsonb_build_object('rol', p_role));
end;
$$;

revoke execute on function public.list_company_members(uuid) from public, anon;
grant execute on function public.list_company_members(uuid) to authenticated;
revoke execute on function public.add_company_member(uuid, text, text) from public, anon;
grant execute on function public.add_company_member(uuid, text, text) to authenticated;
revoke execute on function public.set_company_member_active(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.set_company_member_active(uuid, uuid, text, boolean) to authenticated;

notify pgrst, 'reload schema';
