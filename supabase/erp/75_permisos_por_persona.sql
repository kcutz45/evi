-- =====================================================================
-- 75_permisos_por_persona.sql — cada permiso: según su puesto, permitido o quitado
-- PROPÓSITO: Poder quitarle a una persona un permiso que trae su puesto,
--            además de darle uno que no trae.
-- POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): los permisos por usuario
--            eran muy básicos; solo se podían sumar.
--
-- QUÉ CAMBIA:
--   member_permission_grants.denied    → true: quitado a esa persona.
--   app.has_permission                 → lo quitado gana sobre el puesto. El
--              Dueño de la empresa siempre puede todo.
--   public.set_member_permission_mode  → 'rol', 'permitido' o 'quitado'.
--   public.set_member_permission       → la de antes (37, 47): sigue sirviendo.
--   public.list_company_members        → además, permisos_quitados.
--
-- Nadie gana ni pierde nada al correrlo: todos quedan «según su puesto» más
-- lo que ya se les había dado.
--
-- SEGURIDAD: Las mismas reglas de 47: cada quien maneja solo a su gente y solo
--            con permisos que tiene; nadie cambia los suyos.
-- DEPENDE DE: 01 a 74. Se puede volver a correr. Si se repite 37, 47 o 66,
--             correr este otra vez.
-- USADO EN:   services/erp/personalService.ts, empresaService.ts
-- PROBADO EN: tests/permisos_persona.mjs
-- =====================================================================

alter table public.member_permission_grants add column if not exists denied boolean not null default false;
alter table public.member_permission_grants drop constraint if exists member_permission_grants_un_estado;
alter table public.member_permission_grants add constraint member_permission_grants_un_estado check (not (active and denied));

-- ---------------------------------------------------------------------
-- 1. Quién puede qué
-- ---------------------------------------------------------------------
create or replace function app.has_permission(p_company uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.company_members m
      left join public.role_permissions rp
        on rp.role_code = m.role_code and rp.permission_code = p_permission
      -- Lo dado o quitado aparte vale solo con algún puesto vigente en la empresa.
      left join public.member_permission_grants g
        on g.company_id = m.company_id and g.user_id = m.user_id and g.permission_code = p_permission
     where m.company_id = p_company and m.user_id = (select auth.uid()) and m.active
       and (m.valid_until is null or m.valid_until > now())
       and (m.role_code = 'dueno'
            or (not coalesce(g.denied, false) and (rp.permission_code is not null or coalesce(g.active, false)))));
$$;

-- ---------------------------------------------------------------------
-- 2. Cambiarlo
-- ---------------------------------------------------------------------
create or replace function public.set_member_permission_mode(p_company uuid, p_user uuid, p_permission text, p_mode text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_antes text;
begin
  perform app.require_manage_member(p_company, p_user);
  if p_mode is null or p_mode not in ('rol', 'permitido', 'quitado') then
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
  if exists (select 1 from public.company_members
              where company_id = p_company and user_id = p_user and role_code = 'dueno' and active) then
    perform app.fail('DUENO_PUEDE_TODO');
  end if;
  select case when denied then 'quitado' when active then 'permitido' else 'rol' end into v_antes
    from public.member_permission_grants
   where company_id = p_company and user_id = p_user and permission_code = p_permission;
  insert into public.member_permission_grants (company_id, user_id, permission_code, active, denied)
  values (p_company, p_user, p_permission, p_mode = 'permitido', p_mode = 'quitado')
  on conflict (company_id, user_id, permission_code)
  do update set active = excluded.active, denied = excluded.denied, granted_by = auth.uid(), updated_at = now();
  perform app.audit(p_company, 'permiso.cambiar', 'member_permission_grants', p_user::text,
                    jsonb_build_object('permiso', p_permission, 'modo', coalesce(v_antes, 'rol')),
                    jsonb_build_object('permiso', p_permission, 'modo', p_mode));
end;
$$;

-- La de antes, para una app abierta con la versión anterior: dar o volver al puesto.
create or replace function public.set_member_permission(p_company uuid, p_user uuid, p_permission text, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.set_member_permission_mode(p_company, p_user, p_permission,
    case when p_active then 'permitido' when not p_active then 'rol' end);
end;
$$;

-- ---------------------------------------------------------------------
-- 3. La lista del equipo, con lo quitado (se agrega a la de 47)
-- ---------------------------------------------------------------------
do $$
declare
  v_def text := pg_get_functiondef('public.list_company_members(uuid)'::regprocedure);
  v_ancla constant text := $q$'permisos_extra', coalesce($q$;
begin
  if position('permisos_quitados' in v_def) > 0 then
    return;
  end if;
  if position(v_ancla in v_def) = 0 then
    raise exception 'No se encontró permisos_extra en list_company_members';
  end if;
  execute replace(v_def, v_ancla,
    $q$'permisos_quitados', coalesce((select jsonb_agg(d.permission_code order by d.permission_code)
                                            from public.member_permission_grants d
                                           where d.company_id = p_company and d.user_id = u.id and d.denied), '[]'::jsonb),
               $q$ || v_ancla);
end;
$$;

revoke execute on function public.set_member_permission_mode(uuid, uuid, text, text) from public, anon;
grant execute on function public.set_member_permission_mode(uuid, uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
