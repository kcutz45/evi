-- =====================================================================
-- 40_orden_estado_cuenta_proveedor.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Fija el orden de las facturas con saldo («pendientes») que
--            manda supplier_statement (39): de la que vence antes a la que
--            vence después, el mismo orden con que pay_supplier reparte.
--
-- POR QUÉ EXISTE: En el 39 el jsonb_agg de «pendientes» no tenía ORDER BY:
--            salía en el orden de app.supplier_open_invoices, pero Postgres
--            no lo garantiza. La app calcula el reparto automático con ese
--            orden (lib/porPagar.ts, repartirPago) para mostrar qué facturas
--            quedan pagadas; si no coincide con la base, lo que se ve en
--            «Revisar y pagar» sería distinto de lo que se guarda.
--            WITH ORDINALITY numera las filas en el orden que las devuelve
--            la función (due_date, invoice_date, created_at, id), así que
--            es exactamente el orden de app.supplier_payment_plan.
--
-- CAMBIA:    Solo public.supplier_statement. El resto del 39 queda igual.
--            Si se vuelve a correr el 39, correr este otra vez.
-- DEPENDE DE: 39_cuentas_por_pagar.sql
-- Se puede volver a correr.
-- =====================================================================

create or replace function public.supplier_statement(p_company uuid, p_supplier uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_s public.suppliers%rowtype;
begin
  perform app.require_payer(p_company);
  select * into v_s from public.suppliers where id = p_supplier and company_id = p_company;
  if v_s.id is null then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  return jsonb_build_object(
    'proveedor', jsonb_build_object('id', v_s.id, 'nombre', v_s.name, 'nit', v_s.nit, 'telefono', v_s.phone,
                                    'archivado', v_s.archived, 'dias_credito', v_s.credit_days),
    'pendientes', coalesce((select jsonb_agg(jsonb_build_object(
                     'id', o.invoice_id, 'serie', o.serie, 'numero', o.numero, 'tipo', o.tipo,
                     'fecha', o.fecha, 'vence', o.vence, 'total', o.total, 'pagado', o.pagado,
                     'pendiente', o.pendiente)
                   order by o.n)
                   from app.supplier_open_invoices(p_company, p_supplier) with ordinality
                        as o(invoice_id, serie, numero, tipo, fecha, vence, total, pagado, pendiente, n)), '[]'::jsonb),
    'pagos', coalesce((select jsonb_agg(jsonb_build_object(
                'id', p.id, 'fecha', p.payment_date, 'creado', p.created_at, 'monto', p.amount,
                'forma', p.method, 'referencia', p.reference, 'cuenta', a.name, 'estado', p.status,
                'motivo_anulacion', p.void_reason,
                -- Se puede anular: confirmado y, si salió de un turno, que siga abierto.
                'turno_abierto', coalesce(c.status = 'abierta', true),
                'documentos', (select coalesce(jsonb_agg(jsonb_build_object(
                                        'serie', i.fel_series, 'numero', i.fel_number, 'monto', pa.amount)), '[]'::jsonb)
                                 from public.payment_allocations pa
                                 join public.supplier_invoices i on i.id = pa.supplier_invoice_id
                                where pa.payment_id = p.id))
              order by p.created_at desc)
              from (select * from public.payments
                     where company_id = p_company and supplier_id = p_supplier and direction = 'saliente'
                     order by created_at desc limit 100) p
              join public.money_accounts a on a.id = p.money_account_id
              left join public.cash_sessions c on c.id = p.cash_session_id), '[]'::jsonb));
end;
$$;

revoke execute on function public.supplier_statement(uuid, uuid) from public, anon;
grant execute on function public.supplier_statement(uuid, uuid) to authenticated;
