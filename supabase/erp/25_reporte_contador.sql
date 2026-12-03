-- =====================================================================
-- 25_reporte_contador.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Reporte del mes para el contador en una sola llamada:
--            libro de compras (con IVA), resumen de ventas, IVA del mes,
--            movimientos de dinero por motivo, pagos a proveedores,
--            saldos de las cuentas de dinero al cierre y papeles que faltan.
--
-- POR QUÉ EXISTE: El contador no debería pedir capturas ni armar el mes a
--            mano. Todo sale de lo ya registrado (facturas, pagos, libro y
--            money_movements); aquí solo se lee, nunca se escribe.
--
-- REGLAS:
--   - Permiso reportes.ver (Contador; Dueño y Gerente lo tienen todo).
--   - Solo documentos confirmados; los anulados no cuentan.
--   - IVA crédito solo de documentos tipo 'factura' (recibos no dan crédito).
--   - Saldos al cierre: suma del libro hasta el último día del mes (también
--     cuentas archivadas que aún tengan saldo).
--   - Montos brutos: devoluciones y notas de crédito no se restan todavía.
--   - Los anulados se ven según su estado de hoy: 'generado_en' dice cuándo.
--
-- DEPENDE DE: 01 a 24.
-- USADO EN:   services/erp/reporteService.ts
-- =====================================================================

-- Índices por fecha para no recorrer todo el historial de compras y pagos.
create index if not exists supplier_invoices_company_date_idx
  on public.supplier_invoices (company_id, invoice_date) where status = 'confirmada';
create index if not exists payments_company_date_idx
  on public.payments (company_id, payment_date) where direction = 'saliente' and status = 'confirmado';

-- p_month 1..12. Devuelve un jsonb (ver la forma al final de la función).
create or replace function public.accountant_month_report(p_company uuid, p_year int, p_month int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_desde date;
  v_hasta date;
begin
  perform app.require_permission(p_company, 'reportes.ver');
  if p_month is null or p_year is null or p_month not between 1 and 12 or p_year not between 2020 and 2100 then
    perform app.fail('PERIODO_INVALIDO', p_year || '-' || p_month);
  end if;
  v_desde := make_date(p_year, p_month, 1);
  v_hasta := (v_desde + interval '1 month - 1 day')::date;

  return jsonb_build_object(
    'generado_en', now(),
    'periodo', jsonb_build_object('desde', v_desde, 'hasta', v_hasta,
      'estado', coalesce((select status from public.periods
                           where company_id = p_company and year = p_year and month = p_month), 'abierto')),

    -- Libro de compras: una fila por documento del mes.
    'compras', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', i.id, 'fecha', i.invoice_date, 'tipo', i.doc_kind, 'serie', i.fel_series, 'numero', i.fel_number,
               'nit', s.nit, 'proveedor', s.name, 'base', i.total - i.vat, 'iva', i.vat, 'total', i.total,
               'pago', i.payment_status, 'pendiente_papel', i.fel_number like 'PEND-%')
             order by i.invoice_date, i.fel_series, i.fel_number)
        from public.supplier_invoices i
        join public.suppliers s on s.id = i.supplier_id and s.company_id = p_company
       where i.company_id = p_company and i.status = 'confirmada'
         and i.invoice_date between v_desde and v_hasta), '[]'::jsonb),

    'ventas', (
      select jsonb_build_object('cantidad', count(*), 'base', coalesce(sum(total - vat), 0),
                                'iva', coalesce(sum(vat), 0), 'total', coalesce(sum(total), 0))
        from public.sales
       where company_id = p_company and status = 'confirmada'
         and business_date between v_desde and v_hasta),

    'iva', jsonb_build_object(
      'debito', (select coalesce(sum(vat), 0) from public.sales
                  where company_id = p_company and status = 'confirmada'
                    and business_date between v_desde and v_hasta),
      'credito', (select coalesce(sum(vat), 0) from public.supplier_invoices
                   where company_id = p_company and status = 'confirmada' and doc_kind = 'factura'
                     and invoice_date between v_desde and v_hasta)),

    -- Totales por motivo y el detalle (con nota) para gastos y cargos.
    'dinero', coalesce((
      select jsonb_agg(jsonb_build_object('motivo', reason, 'entra', direction = 'entra',
                                          'cantidad', n, 'total', t) order by reason, direction)
        from (select reason, direction, count(*) n, sum(amount) t
                from public.money_movements
               where company_id = p_company and movement_date between v_desde and v_hasta
               group by reason, direction) x), '[]'::jsonb),
    'movimientos', coalesce((
      select jsonb_agg(jsonb_build_object('fecha', m.movement_date, 'cuenta', a.name, 'destino', ta.name, 'motivo', m.reason,
                                          'entra', m.direction = 'entra', 'monto', m.amount, 'nota', m.note)
             order by m.movement_date, m.created_at)
        from public.money_movements m
        join public.money_accounts a on a.id = m.money_account_id and a.company_id = p_company
        left join public.money_accounts ta on ta.id = m.to_account_id and ta.company_id = p_company
       where m.company_id = p_company and m.movement_date between v_desde and v_hasta), '[]'::jsonb),

    'pagos', coalesce((
      select jsonb_agg(jsonb_build_object('fecha', p.payment_date, 'proveedor', coalesce(s.name, pc.name, 'Otro'), 'cuenta', a.name,
                                          'metodo', p.method, 'referencia', p.reference, 'monto', p.amount)
             order by p.payment_date, p.created_at)
        from public.payments p
        left join public.suppliers s on s.id = p.supplier_id and s.company_id = p_company
        left join public.companies pc on pc.id = p.partner_company_id
        join public.money_accounts a on a.id = p.money_account_id and a.company_id = p_company
       where p.company_id = p_company and p.direction = 'saliente' and p.status = 'confirmado'
         and p.customer_id is null
         and p.payment_date between v_desde and v_hasta), '[]'::jsonb),

    'saldos', coalesce((
      select jsonb_agg(jsonb_build_object('cuenta', a.name, 'tipo', a.kind, 'archivada', a.archived, 'saldo', coalesce(b.saldo, 0))
             order by a.kind, a.name)
        from public.money_accounts a
        left join lateral (
          select sum(l.debit - l.credit) saldo
            from public.ledger_lines l
            join public.ledger_entries e on e.id = l.entry_id
           where l.account_id = a.ledger_account_id and l.company_id = p_company and e.entry_date <= v_hasta) b on true
       where a.company_id = p_company and (not a.archived or coalesce(b.saldo, 0) <> 0)), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.accountant_month_report(uuid, int, int) from public, anon;
grant execute on function public.accountant_month_report(uuid, int, int) to authenticated;

notify pgrst, 'reload schema';
