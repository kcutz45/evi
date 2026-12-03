-- =====================================================================
-- 19_rpc_lotes_pendientes.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Completar después el lote y el vencimiento de mercadería
--            que se recibió con el lote "pendiente".
--
-- POR QUÉ EXISTE: Cuando llegan diez camiones juntos no da tiempo de
--            anotar lote por lote. La recepción guarda un lote temporal
--            "PEND-…" sin fecha (la base exige lote si el producto
--            controla vencimiento) y bodega lo completa con calma. Hasta
--            entonces la existencia se puede vender y aparece en
--            "Lotes pendientes".
--
-- REGLAS:
--   - Solo se completa un lote cuyo código empieza con PEND-.
--   - Código y fecha son obligatorios; la fecha no puede haber pasado.
--   - El código real no puede repetir otro lote del mismo producto.
--   - Queda en la bitácora (antes y después).
--
-- DEPENDE DE: 01 a 18.
-- USADO EN:   services/erp/loteService.ts
-- =====================================================================

create or replace function public.complete_lot(p_company uuid, p_lot uuid, p_code text, p_expiry date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_lot  public.lots%rowtype;
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  perform app.require_permission(p_company, 'compra.recibir');
  select * into v_lot from public.lots where id = p_lot and company_id = p_company for update;
  if v_lot.id is null then
    perform app.fail('LOTE_INVALIDO');
  end if;
  if v_lot.code not like 'PEND-%' then
    perform app.fail('LOTE_YA_COMPLETO', v_lot.code);
  end if;
  if v_code = '' or v_code like 'PEND-%' or p_expiry is null then
    perform app.fail('LOTE_REQUERIDO', 'anotá lote y vencimiento');
  end if;
  if p_expiry < app.gt_today() then
    perform app.fail('LOTE_VENCIDO', v_code);
  end if;
  if exists (select 1 from public.lots where variant_id = v_lot.variant_id and code = v_code and id <> v_lot.id) then
    perform app.fail('LOTE_REPETIDO', v_code);
  end if;
  update public.lots set code = v_code, expiry_date = p_expiry where id = v_lot.id;
  perform app.audit(p_company, 'lote.completar', 'lots', v_lot.id::text,
    jsonb_build_object('code', v_lot.code, 'expiry_date', v_lot.expiry_date),
    jsonb_build_object('code', v_code, 'expiry_date', p_expiry));
end;
$$;

revoke execute on function public.complete_lot(uuid, uuid, text, date) from public, anon;
grant execute on function public.complete_lot(uuid, uuid, text, date) to authenticated;

-- Que la API (PostgREST) vea la función nueva sin esperar.
notify pgrst, 'reload schema';
