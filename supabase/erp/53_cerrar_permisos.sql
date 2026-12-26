-- =====================================================================
-- 53_cerrar_permisos.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Quitar permisos que sobraban antes de publicar:
--   1. Sin sesión no se toca ninguna tabla, y de las funciones solo queda
--      login_account_status (el aviso del acceso).
--   2. El libro de movimientos de dinero, solo lectura para la app.
--   3. Lo que se cree después nace cerrado para quien no tiene sesión.
--
-- POR QUÉ EXISTE: Supabase da permiso amplio a todo lo nuevo. 12 lo cerró
--            para lo que existía, pero money_movements (24) y los combos
--            (33) se crearon después. Las reglas por fila y los permisos de
--            cada función ya impedían usarlos: esto es la segunda puerta.
--
-- REGLAS: No borra ni cambia datos. Re-ejecutable.
-- DEPENDE DE: 01 a 52. PROBADO EN: tests/seguridad.mjs
-- =====================================================================

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.login_account_status(text) to anon;

revoke insert, update, delete, truncate, references, trigger on public.money_movements from authenticated;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;

notify pgrst, 'reload schema';
