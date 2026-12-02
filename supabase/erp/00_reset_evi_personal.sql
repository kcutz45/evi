-- =====================================================================
-- 00_reset_evi_personal.sql — EVI ERP
-- ---------------------------------------------------------------------
-- ⚠️  DESTRUCTIVO. BORRA TODA LA BASE DE EVI PERSONAL (movimientos,
--     cuentas, eventos, metas, por cobrar, analytics, waitlist).
--
-- PROPÓSITO: Dejar el proyecto de Supabase limpio para instalar el ERP
--            (01 a 13). La app personal actual deja de funcionar.
--
-- ANTES DE CORRERLO:
--   1. Respaldo: Supabase → Database → Backups (o `supabase db dump`).
--   2. Confirmar que se está en el proyecto correcto (idealmente uno
--      NUEVO para el ERP; así EVI personal sigue vivo en el otro).
--   3. Los usuarios de auth.users NO se borran.
--
-- DEPENDE DE: supabase/schema.sql + supabase/migrations (EVI personal).
-- USADO EN:   solo una vez, al migrar.
-- =====================================================================

begin;

drop schema if exists analytics cascade;

drop view if exists public.vw_event_budget, public.vw_monthly_summary,
  public.vw_account_balances, public.vw_receivables_summary cascade;

drop table if exists
  public.savings_contributions, public.savings_goals, public.account_transfers,
  public.receivables, public.event_tasks, public.movements, public.events,
  public.categories, public.accounts, public.analytics_events, public.waitlist,
  public.profiles
cascade;

drop trigger if exists on_auth_user_created on auth.users;

drop function if exists
  public.assert_own_account, public.check_movement_account, public.check_receivable_account,
  public.close_event_and_transfer, public.create_default_account, public.create_split_expense,
  public.gt_today, public.handle_new_user, public.set_movement_accounting,
  public.set_receivable_collected_at, public.set_task_completed_at, public.set_updated_at,
  public.sync_goal_saved_amount
cascade;

commit;
