-- =====================================================================
-- 74_cerrar_costos.sql — EVI ERP
-- PROPÓSITO: Que la base deje de entregar costos, compras y proveedores a
--            quien no tiene permiso para verlos.
--
-- POR QUÉ EXISTE: La base aplica la misma regla que la pantalla (31-dic-2026).
--
-- CORRER DESPUÉS de publicar la app que usa 73_ver_costos.sql. Con la app
--            anterior, Movimientos y Pedidos darían error al leer el costo.
--
-- DECISIONES:
--   - Tablas que son solo de compras: se cierra la fila.
--   - Tablas que otros necesitan (movimientos, ventas, pedidos): se cierra
--     la columna del costo; quien puede la pide con las funciones del 73.
--   - Las funciones de la base no cambian: corren como dueñas de las tablas.
--   - Re-ejecutable. Si se vuelve a correr 12, 61 o 63, correr este otra vez.
--
-- DEPENDE DE: 73_ver_costos.sql
-- PROBADO EN: tests/ver_costos.mjs
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Filas: costos y facturas, solo quien ve costos.
-- ---------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['variant_costs', 'cost_layers', 'supplier_products', 'supplier_invoices', 'supplier_credit_notes'] loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (company_id in (select app.companies_with(app.cost_permissions())))', t || '_read', t);
  end loop;
  -- Proveedores, pedidos y entregas: también quien revisa lo que llega.
  foreach t in array array['suppliers', 'supplier_visitors', 'purchase_orders', 'purchase_receipts'] loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (company_id in (select app.companies_with(app.purchase_permissions())))', t || '_read', t);
  end loop;
end;
$$;

-- Las líneas se ven si se ve su documento, que ya filtra arriba.
drop policy if exists supplier_invoice_lines_read on public.supplier_invoice_lines;
create policy supplier_invoice_lines_read on public.supplier_invoice_lines for select to authenticated
  using (exists (select 1 from public.supplier_invoices p where p.id = invoice_id));
drop policy if exists supplier_invoice_receipts_read on public.supplier_invoice_receipts;
create policy supplier_invoice_receipts_read on public.supplier_invoice_receipts for select to authenticated
  using (exists (select 1 from public.supplier_invoices p where p.id = invoice_id));
drop policy if exists purchase_order_lines_read on public.purchase_order_lines;
create policy purchase_order_lines_read on public.purchase_order_lines for select to authenticated
  using (exists (select 1 from public.purchase_orders p where p.id = order_id));
-- La app solo lee estas líneas en pantallas con costos.
drop policy if exists purchase_receipt_lines_read on public.purchase_receipt_lines;
create policy purchase_receipt_lines_read on public.purchase_receipt_lines for select to authenticated
  using (exists (select 1 from public.purchase_receipts p where p.id = receipt_id
                  and p.company_id in (select app.companies_with(app.cost_permissions()))));

-- ---------------------------------------------------------------------
-- 2. Columnas: se vuelve a dar la lectura de todas menos las del costo.
--    Si después se agrega una columna a estas tablas, correr este archivo.
-- ---------------------------------------------------------------------
do $$
declare
  r record;
  v_cols text;
begin
  for r in select * from (values
      ('stock_moves', array['unit_cost']), ('purchase_order_lines', array['unit_cost', 'cost_as_paid']),
      ('sale_lines', array['unit_cost']), ('sale_line_components', array['unit_cost']), ('sales', array['cost_total']),
      ('inventory_document_lines', array['unit_cost']), ('intercompany_transfer_lines', array['unit_cost'])) x(tabla, ocultas) loop
    select string_agg(quote_ident(c.column_name), ', ') into v_cols
      from information_schema.columns c
     where c.table_schema = 'public' and c.table_name = r.tabla and c.column_name <> all (r.ocultas);
    execute format('revoke select on public.%I from authenticated', r.tabla);
    execute format('grant select (%s) on public.%I to authenticated', v_cols, r.tabla);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Seguimiento de pedidos y acuerdos: la misma regla. Solo cambia quién
--    entra, no la función.
-- ---------------------------------------------------------------------
do $$
declare
  f regprocedure;
  v_def text;
begin
  foreach f in array array['public.purchase_order_tracking(uuid)'::regprocedure, 'public.order_agreements(uuid)'::regprocedure] loop
    v_def := replace(pg_get_functiondef(f), 'not app.is_member(p_company)',
                     'not (p_company in (select app.companies_with(app.purchase_permissions())))');
    if position('app.purchase_permissions()' in v_def) = 0 then
      raise exception 'No se encontró la revisión de acceso en %', f;
    end if;
    execute v_def;
  end loop;
end;
$$;

notify pgrst, 'reload schema';
