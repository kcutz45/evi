-- =====================================================================
-- 66_cada_quien_su_negocio.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Que cada persona entre solo a los negocios donde está como
--            Dueño o como parte del equipo. También el dueño general.
--
-- POR QUÉ EXISTE: user_profiles.is_owner abría todas las empresas, para
--            leer y para escribir, incluidas las que otra persona crea al
--            registrarse. Pedido del dueño (29-dic-2026).
--
-- REGLAS:
--   - El acceso sale solo de company_members. Ser dueño general queda
--     para crear empresas y nombrar a otro Dueño EN las suyas.
--   - No agrega ni quita a nadie de ninguna empresa, ni borra datos.
--   - Si el dueño general no figura como Dueño en ninguna empresa, se
--     detiene sin cambiar nada: se quedaría sin entrar a ninguna.
--   - Al final muestra a cuáles entra. Revisar esa lista.
--   - Re-ejecutable. Si se vuelve a correr 09, 31, 35, 37, 47 o 48,
--     correr este otra vez: devuelven el acceso general.
--
-- DEPENDE DE: 01 a 48.
-- PROBADO EN: tests/cada_quien_su_negocio.mjs
-- =====================================================================

do $$
begin
  if exists (select 1 from public.user_profiles where is_owner)
     and not exists (
       select 1 from public.user_profiles p
         join public.company_members m on m.user_id = p.id and m.role_code = 'dueno' and m.active
          and (m.valid_until is null or m.valid_until > now())
         join public.companies c on c.id = m.company_id and c.active
        where p.is_owner) then
    raise exception 'No se cambió nada: el dueño general no figura como Dueño en ninguna empresa.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 1. Quién entra y qué puede hacer: solo por su lugar en la empresa
-- ---------------------------------------------------------------------
create or replace function app.is_member(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.company_members m
     where m.company_id = p_company and m.user_id = (select auth.uid()) and m.active
       and (m.valid_until is null or m.valid_until > now()));
$$;

create or replace function app.is_company_owner(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.company_members m
     where m.company_id = p_company and m.user_id = (select auth.uid()) and m.active and m.role_code = 'dueno'
       and (m.valid_until is null or m.valid_until > now()));
$$;

-- El Dueño de la empresa puede todo en la suya, como antes el general.
create or replace function app.has_permission(p_company uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
           select 1
             from public.company_members m
             left join public.role_permissions rp
               on rp.role_code = m.role_code and rp.permission_code = p_permission
            where m.company_id = p_company and m.user_id = (select auth.uid()) and m.active
              and (m.valid_until is null or m.valid_until > now())
              and (m.role_code = 'dueno' or rp.permission_code is not null))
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

create or replace function app.sees_cash(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.has_permission(p_company, 'caja.cuadrar') or app.has_permission(p_company, 'reportes.ver');
$$;

create or replace function app.limit_value(p_company uuid, p_key text, p_user uuid default auth.uid())
returns numeric language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.company_members d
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

-- La usan las políticas de abajo.
grant execute on function app.is_company_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Políticas que miraban al dueño general
-- ---------------------------------------------------------------------
-- El nombre de otra persona: solo si es del equipo de una empresa propia.
drop policy if exists user_profiles_read on public.user_profiles;
create policy user_profiles_read on public.user_profiles for select to authenticated
  using (id = (select auth.uid()) or exists (
    select 1 from public.company_members m where m.user_id = user_profiles.id and app.is_company_owner(m.company_id)));

drop policy if exists companies_update on public.companies;
create policy companies_update on public.companies for update to authenticated
  using (app.is_company_owner(id)) with check (app.is_company_owner(id));

drop policy if exists business_days_insert on public.business_days;
create policy business_days_insert on public.business_days for insert to authenticated
  with check (app.is_company_owner(company_id));
drop policy if exists business_days_update on public.business_days;
create policy business_days_update on public.business_days for update to authenticated
  using (app.is_company_owner(company_id)) with check (app.is_company_owner(company_id));

-- Une dos empresas: hay que ser Dueño de las dos.
drop policy if exists split_sale_rules_insert on public.split_sale_rules;
create policy split_sale_rules_insert on public.split_sale_rules for insert to authenticated
  with check (app.is_company_owner(origin_company_id) and app.is_company_owner(owner_company_id));
drop policy if exists split_sale_rules_update on public.split_sale_rules;
create policy split_sale_rules_update on public.split_sale_rules for update to authenticated
  using (app.is_company_owner(origin_company_id) and app.is_company_owner(owner_company_id))
  with check (app.is_company_owner(origin_company_id) and app.is_company_owner(owner_company_id));

-- ---------------------------------------------------------------------
-- 3. Funciones del dueño general, ahora solo sobre sus empresas
-- ---------------------------------------------------------------------
-- Sin la segunda línea podría darse acceso a sí mismo en una ajena.
create or replace function public.set_member(p_company uuid, p_user uuid, p_role text, p_active boolean,
                                             p_valid_until timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_owner();
  perform app.require_company_owner(p_company);
  insert into public.company_members (company_id, user_id, role_code, active, valid_until)
  values (p_company, p_user, p_role, p_active, p_valid_until)
  on conflict (company_id, user_id, role_code)
  do update set active = excluded.active, valid_until = excluded.valid_until;
  perform app.audit(p_company, 'miembro.cambiar', 'company_members', p_user::text, null,
                    jsonb_build_object('rol', p_role, 'activo', p_active, 'hasta', p_valid_until));
end;
$$;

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
      from public.companies c where c.active and app.is_company_owner(c.id)), '[]'::jsonb);
end;
$$;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- 4. A qué empresas entra el dueño general desde ahora
-- ---------------------------------------------------------------------
select c.name as empresa,
       case when exists (
         select 1 from public.company_members m join public.user_profiles p on p.id = m.user_id and p.is_owner
          where m.company_id = c.id and m.active and (m.valid_until is null or m.valid_until > now()))
       then 'Sí entra' else 'Ya no entra' end as dueno_general
  from public.companies c
 where c.active
 order by 2 desc, 1;
