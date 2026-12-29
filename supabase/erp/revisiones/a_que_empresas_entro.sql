-- =====================================================================
-- a_que_empresas_entro.sql — EVI ERP
-- PROPÓSITO: Ver, ANTES de correr 66_cada_quien_su_negocio.sql, en qué
--            empresas figura el dueño general. Solo lee: no cambia nada.
-- POR QUÉ EXISTE: Después del 66, a las que digan «No figura» ya no entra.
-- =====================================================================
select c.name as empresa, c.created_at::date as creada,
       coalesce((select string_agg(m.role_code, ', ')
                   from public.company_members m join public.user_profiles p on p.id = m.user_id and p.is_owner
                  where m.company_id = c.id and m.active and (m.valid_until is null or m.valid_until > now())),
                'No figura') as dueno_general,
       (select count(distinct m.user_id) from public.company_members m
          left join public.user_profiles p on p.id = m.user_id
         where m.company_id = c.id and m.active and not coalesce(p.is_owner, false)) as otras_personas
  from public.companies c
 where c.active
 order by 3, 1;
