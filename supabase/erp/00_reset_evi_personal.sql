  -- =====================================================================
  -- 00_reset_evi_personal.sql — EVI ERP
  -- ---------------------------------------------------------------------
  -- ⚠️  DESTRUCTIVO. BORRA TODO lo que hay en el esquema public (tablas,
  --     vistas, funciones, tipos), el esquema analytics y, si ya se había
  --     instalado, el ERP anterior (esquema app). No se puede deshacer.
  --
  -- PROPÓSITO: Dejar el proyecto de Supabase de EVI personal limpio para
  --            instalar el ERP (01 a 13). Decidido el 2 de diciembre de
  --            2026: los datos de EVI personal eran de prueba
  --            (proyecto de universidad) y se borran sin respaldo.
  --
  -- QUÉ NO BORRA: auth.users (las cuentas siguen; 13_arranque les crea su
  --            perfil), Storage ni las extensiones de Supabase.
  --
  -- Se puede correr más de una vez: deja todo limpio cada vez.
  --
  -- DEPENDE DE: nada.
  -- USADO EN:   instalación del ERP sobre el proyecto existente.
  -- =====================================================================
  
  -- Trigger viejo de perfiles sobre auth.users.
  drop trigger if exists on_auth_user_created on auth.users;
  drop trigger if exists on_auth_user_created_erp on auth.users;
  
  drop schema if exists analytics cascade;
  drop schema if exists app cascade;
  
  -- Todo lo de public, sin depender de una lista (por si quedó algo creado
  -- a mano). Las funciones de extensiones (deptype 'e') no se tocan.
  do $$
  declare
    r record;
  begin
    for r in select c.relname, c.relkind from pg_class c join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'public' and c.relkind in ('v', 'm')
                and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e') loop
      execute format('drop %s if exists public.%I cascade',
                     case r.relkind when 'm' then 'materialized view' else 'view' end, r.relname);
    end loop;
  
    for r in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'public' and c.relkind in ('r', 'p')
                and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e') loop
      execute format('drop table if exists public.%I cascade', r.relname);
    end loop;
  
    for r in select p.oid::regprocedure as firma from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') loop
      execute format('drop function if exists %s cascade', r.firma);
    end loop;
  
    for r in select t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace
              where n.nspname = 'public' and t.typtype in ('e', 'd', 'c')
                and not exists (select 1 from pg_class c where c.reltype = t.oid)
                and not exists (select 1 from pg_depend d where d.objid = t.oid and d.deptype = 'e') loop
      execute format('drop type if exists public.%I cascade', r.typname);
    end loop;
  end;
  $$;
  
  -- Usuario de lectura que creaba EVI personal para Looker.
  do $$
  begin
    if exists (select 1 from pg_roles where rolname = 'looker_readonly') then
      execute 'drop owned by looker_readonly';
      execute 'drop role looker_readonly';
    end if;
  exception when others then
    raise notice 'No se pudo borrar el rol looker_readonly (%); no afecta al ERP.', sqlerrm;
  end;
  $$;
