-- =====================================================================
-- 12_seguridad.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Quién puede ver y escribir qué.
--            1. RLS en TODAS las tablas: solo se ve lo de las empresas
--               donde uno es miembro.
--            2. Nadie borra nada (sin DELETE para la app).
--            3. Documentos, existencias, asientos y bitácora: solo por
--               RPC. La app solo escribe directo datos maestros
--               (catálogo, clientes, precios…), con permiso.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3.1 y R1-R3 (hoy todo se puede
--            borrar y editar desde el navegador).
--
-- DEPENDE DE: 01 a 11.
-- USADO EN:   todas las consultas de la app.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Punto de partida: la app no tiene ningún privilegio.
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema app from public, anon, authenticated;

-- Lectura para usuarios con sesión (las políticas filtran por empresa).
grant select on all tables in schema public to authenticated;

-- Las políticas usan estas funciones; deben poder ejecutarse.
grant execute on function app.is_owner(), app.is_member(uuid), app.has_permission(uuid, text)
  to authenticated;
-- La usa el check de barcodes cuando el Gerente registra un código.
grant execute on function app.normalize_barcode(text) to authenticated;

-- ---------------------------------------------------------------------
-- 2. RLS en todo. Lectura por membresía para las tablas con company_id.
-- ---------------------------------------------------------------------
do $$
declare
  t record;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind = 'r' loop
    execute format('alter table public.%I enable row level security', t.relname);
  end loop;

  for t in select table_name from information_schema.columns
            where table_schema = 'public' and column_name = 'company_id'
              and table_name not in ('audit_log', 'expense_shares') loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (app.is_member(company_id))',
      t.table_name || '_read', t.table_name);
  end loop;
end;
$$;

-- Tablas globales (catálogos fijos).
create policy units_read on public.units for select to authenticated using (true);
create policy roles_read on public.roles for select to authenticated using (true);
create policy permissions_read on public.permissions for select to authenticated using (true);
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);

create policy companies_read on public.companies for select to authenticated using (app.is_member(id));
create policy user_profiles_read on public.user_profiles for select to authenticated
  using (id = auth.uid() or app.is_owner());

-- Bitácora: solo quien tiene permiso de verla; lo global, solo el Dueño.
create policy audit_log_read on public.audit_log for select to authenticated
  using (case when company_id is null then app.is_owner() else app.has_permission(company_id, 'bitacora.ver') end);

create policy expense_shares_read on public.expense_shares for select to authenticated
  using (app.is_member(company_id) or exists (select 1 from public.expenses e where e.id = expense_id and app.is_member(e.company_id)));

-- Tablas hijas: se ven si se ve el documento padre.
create policy assortment_template_lines_read on public.assortment_template_lines for select to authenticated
  using (exists (select 1 from public.assortment_templates p where p.id = template_id and app.is_member(p.company_id)));
create policy sale_lines_read on public.sale_lines for select to authenticated
  using (exists (select 1 from public.sales p where p.id = sale_id and app.is_member(p.company_id)));
create policy sale_line_components_read on public.sale_line_components for select to authenticated
  using (exists (select 1 from public.sale_lines sl join public.sales p on p.id = sl.sale_id
                  where sl.id = sale_line_id and app.is_member(p.company_id)));
create policy sale_return_lines_read on public.sale_return_lines for select to authenticated
  using (exists (select 1 from public.sale_returns p where p.id = return_id and app.is_member(p.company_id)));
create policy purchase_order_lines_read on public.purchase_order_lines for select to authenticated
  using (exists (select 1 from public.purchase_orders p where p.id = order_id and app.is_member(p.company_id)));
create policy purchase_receipt_lines_read on public.purchase_receipt_lines for select to authenticated
  using (exists (select 1 from public.purchase_receipts p where p.id = receipt_id and app.is_member(p.company_id)));
create policy supplier_invoice_receipts_read on public.supplier_invoice_receipts for select to authenticated
  using (exists (select 1 from public.supplier_invoices p where p.id = invoice_id and app.is_member(p.company_id)));
create policy supplier_invoice_lines_read on public.supplier_invoice_lines for select to authenticated
  using (exists (select 1 from public.supplier_invoices p where p.id = invoice_id and app.is_member(p.company_id)));
create policy inventory_document_lines_read on public.inventory_document_lines for select to authenticated
  using (exists (select 1 from public.inventory_documents p where p.id = document_id and app.is_member(p.company_id)));
create policy stock_count_lines_read on public.stock_count_lines for select to authenticated
  using (exists (select 1 from public.stock_counts p where p.id = count_id and app.is_member(p.company_id)));
create policy promotion_items_read on public.promotion_items for select to authenticated
  using (exists (select 1 from public.promotions p where p.id = promotion_id and app.is_member(p.company_id)));
create policy payment_allocations_read on public.payment_allocations for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_id and app.is_member(p.company_id)));
create policy cash_counts_read on public.cash_counts for select to authenticated
  using (exists (select 1 from public.cash_sessions p where p.id = session_id and app.is_member(p.company_id)));
create policy intercompany_transfers_read on public.intercompany_transfers for select to authenticated
  using (app.is_member(from_company_id) or app.is_member(to_company_id));
create policy intercompany_transfer_lines_read on public.intercompany_transfer_lines for select to authenticated
  using (exists (select 1 from public.intercompany_transfers p where p.id = transfer_id
                  and (app.is_member(p.from_company_id) or app.is_member(p.to_company_id))));
create policy split_sale_rules_read on public.split_sale_rules for select to authenticated
  using (app.is_member(origin_company_id) or app.is_member(owner_company_id));
create policy sale_groups_read on public.sale_groups for select to authenticated
  using (app.is_member(origin_company_id));

-- La huella de idempotencia no se le muestra a nadie.
revoke select on public.idempotency_keys from authenticated;

-- ---------------------------------------------------------------------
-- 3. Escritura directa: solo datos maestros, con permiso.
--    Las columnas que no deben cambiar (empresa, tipo, factor…) no se
--    conceden en UPDATE: así un producto no "cambia de empresa" ni una
--    presentación cambia su factor (P01: se crea otra versión).
-- ---------------------------------------------------------------------
create or replace function app.write_policy(p_table text, p_permission text)
returns void language plpgsql set search_path = '' as $$
begin
  execute format(
    'create policy %I on public.%I for insert to authenticated with check (app.has_permission(company_id, %L))',
    p_table || '_insert', p_table, p_permission);
  execute format(
    'create policy %I on public.%I for update to authenticated using (app.has_permission(company_id, %L)) with check (app.has_permission(company_id, %L))',
    p_table || '_update', p_table, p_permission, p_permission);
end;
$$;

select app.write_policy('categories', 'catalogo.editar');
select app.write_policy('active_ingredients', 'catalogo.editar');
select app.write_policy('products', 'catalogo.editar');
select app.write_policy('product_variants', 'catalogo.editar');
select app.write_policy('presentations', 'catalogo.editar');
select app.write_policy('barcodes', 'catalogo.editar');
select app.write_policy('labels', 'catalogo.editar');
select app.write_policy('assortment_templates', 'catalogo.editar');
select app.write_policy('customers', 'clientes.editar');
select app.write_policy('suppliers', 'proveedores.editar');
select app.write_policy('supplier_products', 'proveedores.editar');
select app.write_policy('price_lists', 'precios.editar');
select app.write_policy('coupons', 'promociones.editar');
select app.write_policy('money_accounts', 'config.editar');
select app.write_policy('cash_registers', 'config.editar');
select app.write_policy('expense_categories', 'config.editar');
select app.write_policy('lot_alerts', 'inventario.ajustar');

grant insert on public.categories, public.active_ingredients, public.products, public.product_variants,
  public.presentations, public.barcodes, public.labels, public.assortment_templates,
  public.customers, public.suppliers, public.supplier_products, public.price_lists, public.coupons,
  public.money_accounts, public.cash_registers, public.expense_categories, public.lot_alerts
  to authenticated;

grant update (parent_id, name, margin_target_pct, expiry_alert_days, archived) on public.categories to authenticated;
grant update (name) on public.active_ingredients to authenticated;
grant update (category_id, name, brand, active_ingredient_id, concentration, pharmaceutical_form, laboratory,
              sanitary_registry, sale_condition, fractionable, requires_cold, archived, metadata)
  on public.products to authenticated;
grant update (name, attributes, min_stock, archived) on public.product_variants to authenticated;
grant update (sellable, purchasable, sell_only_sealed, valid_to) on public.presentations to authenticated;
grant update (valid_to) on public.barcodes to authenticated;
grant update (name, capacity, archived) on public.assortment_templates to authenticated;
grant update (nit, name, phone, address, segment, birthday, price_list_id, credit_limit, credit_days,
              credit_blocked, archived) on public.customers to authenticated;
grant update (nit, name, phone, contact_name, credit_days, early_pay_terms, accepts_returns, archived)
  on public.suppliers to authenticated;
grant update (supplier_code, agreed_cost) on public.supplier_products to authenticated;
grant update (name, is_default, archived) on public.price_lists to authenticated;
grant update (max_uses) on public.coupons to authenticated;
grant update (name, bank_name, account_number_last4, archived) on public.money_accounts to authenticated;
grant update (name, location_id, archived) on public.cash_registers to authenticated;
grant update (name, archived) on public.expense_categories to authenticated;

-- Líneas de plantilla de caja surtida (sin company_id: por su plantilla).
create policy assortment_template_lines_write on public.assortment_template_lines for insert to authenticated
  with check (exists (select 1 from public.assortment_templates p
                       where p.id = template_id and app.has_permission(p.company_id, 'catalogo.editar')));
grant insert on public.assortment_template_lines to authenticated;

-- Ubicaciones: solo las reales; las virtuales (system_key) las crea el arranque.
create policy locations_insert on public.locations for insert to authenticated
  with check (app.has_permission(company_id, 'config.editar') and system_key is null
              and kind in ('interna', 'cuarentena'));
create policy locations_update on public.locations for update to authenticated
  using (app.has_permission(company_id, 'config.editar') and system_key is null);
grant insert on public.locations to authenticated;
grant update (name, is_sellable, is_cold, archived) on public.locations to authenticated;

-- Plan de cuentas: se agregan cuentas propias; las del sistema no se tocan.
create policy ledger_accounts_insert on public.ledger_accounts for insert to authenticated
  with check (app.has_permission(company_id, 'config.editar') and system_key is null);
create policy ledger_accounts_update on public.ledger_accounts for update to authenticated
  using (app.has_permission(company_id, 'config.editar') and system_key is null);
grant insert on public.ledger_accounts to authenticated;
grant update (name, archived) on public.ledger_accounts to authenticated;

-- Bloquear un lote (alerta sanitaria FA07, vencido LQ03).
create policy lots_update on public.lots for update to authenticated
  using (app.has_permission(company_id, 'inventario.ajustar'));
grant update (blocked, blocked_reason) on public.lots to authenticated;

-- Empresa: el Dueño cambia datos generales (no el método de costo).
create policy companies_update on public.companies for update to authenticated using (app.is_owner());
grant update (name, legal_name, nit, settings, active) on public.companies to authenticated;

-- Perfil propio: solo el nombre. is_owner nunca desde la app.
create policy user_profiles_update on public.user_profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
grant update (full_name) on public.user_profiles to authenticated;

-- Jornadas y reglas de venta dividida: el Dueño las habilita (§4.13).
create policy business_days_insert on public.business_days for insert to authenticated with check (app.is_owner());
create policy business_days_update on public.business_days for update to authenticated using (app.is_owner());
grant insert on public.business_days to authenticated;
grant update (status, started_at, closed_at, responsible_id, route_name) on public.business_days to authenticated;
create policy split_sale_rules_insert on public.split_sale_rules for insert to authenticated with check (app.is_owner());
create policy split_sale_rules_update on public.split_sale_rules for update to authenticated using (app.is_owner());
grant insert on public.split_sale_rules to authenticated;
grant update (weekdays, owner_location_id, active) on public.split_sale_rules to authenticated;

-- ---------------------------------------------------------------------
-- Precios: un precio por debajo del costo solo con aprobación (LQ04).
-- Cambiar un precio = cerrar el vigente (valid_to) y crear otro.
-- ---------------------------------------------------------------------
create or replace function app.price_allowed(p_company uuid, p_presentation uuid, p_variant uuid,
                                             p_price numeric, p_approval uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_factor numeric;
  v_cost   numeric;
begin
  select pr.factor, coalesce(max(vc.avg_cost), 0) into v_factor, v_cost
    from public.presentations pr
    join public.product_variants v on v.product_id = pr.product_id and (p_variant is null or v.id = p_variant)
    left join public.variant_costs vc on vc.variant_id = v.id and vc.company_id = p_company
   where pr.id = p_presentation and pr.company_id = p_company
   group by pr.factor;
  if v_factor is null then
    return false;
  end if;
  if p_price / v_factor >= v_cost then
    return true;
  end if;
  return exists (select 1 from public.approval_requests a
                  where a.id = p_approval and a.company_id = p_company and a.status = 'aprobada'
                    and a.kind in ('precio', 'liquidacion'));
end;
$$;
grant execute on function app.price_allowed(uuid, uuid, uuid, numeric, uuid) to authenticated;

create policy prices_insert on public.prices for insert to authenticated
  with check (app.has_permission(company_id, 'precios.editar')
              and app.price_allowed(company_id, presentation_id, variant_id, price, approval_id));
create policy prices_update on public.prices for update to authenticated
  using (app.has_permission(company_id, 'precios.editar'));
grant insert on public.prices to authenticated;
grant update (valid_to) on public.prices to authenticated;

-- ---------------------------------------------------------------------
-- Promociones: la app arma el borrador; activarla es RPC.
-- ---------------------------------------------------------------------
create policy promotions_insert on public.promotions for insert to authenticated
  with check (app.has_permission(company_id, 'promociones.editar') and status = 'borrador' and approval_id is null);
create policy promotions_update on public.promotions for update to authenticated
  using (app.has_permission(company_id, 'promociones.editar') and status = 'borrador')
  with check (status in ('borrador', 'anulada'));
grant insert on public.promotions to authenticated;
grant update (name, value, buy_qty, pay_qty, min_amount, starts_at, ends_at, weekdays, segment, max_uses,
              max_per_sale, stackable, priority, status) on public.promotions to authenticated;

create policy promotion_items_insert on public.promotion_items for insert to authenticated
  with check (exists (select 1 from public.promotions p where p.id = promotion_id and p.status = 'borrador'
                       and app.has_permission(p.company_id, 'promociones.editar')));
grant insert on public.promotion_items to authenticated;

create or replace function public.activate_promotion(p_company uuid, p_promotion uuid, p_approval uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_promo public.promotions%rowtype;
begin
  perform app.require_permission(p_company, 'promociones.editar');
  select * into v_promo from public.promotions where id = p_promotion and company_id = p_company for update;
  if v_promo.id is null or v_promo.status not in ('borrador', 'por_autorizar', 'pausada') then
    perform app.fail('PROMOCION_NO_ACTIVABLE');
  end if;
  if not exists (select 1 from public.promotion_items where promotion_id = p_promotion) then
    perform app.fail('PROMOCION_SIN_PRODUCTOS');
  end if;
  -- FA09: nada con receta entra en promoción.
  if exists (select 1 from public.promotion_items i
               left join public.product_variants v on v.id = i.variant_id
               join public.products p on p.id = coalesce(i.product_id, v.product_id,
                      (select product_id from public.presentations where id = i.presentation_id),
                      (select v2.product_id from public.lots l join public.product_variants v2 on v2.id = l.variant_id where l.id = i.lot_id))
              where i.promotion_id = p_promotion and p.sale_condition = 'receta') then
    perform app.fail('PROMOCION_CON_RECETA');
  end if;
  if v_promo.kind = 'liquidacion' then
    perform app.assert_approved(p_company, p_approval, 'liquidacion', p_promotion,
                                jsonb_build_object('promotion_id', p_promotion));
  elsif v_promo.kind = 'porcentaje' and not app.within_limit(p_company, 'promocion', null, v_promo.value) then
    perform app.assert_approved(p_company, p_approval, 'promocion', p_promotion,
                                jsonb_build_object('promotion_id', p_promotion), null, v_promo.value);
  end if;
  update public.promotions set status = 'activa', approval_id = coalesce(p_approval, approval_id) where id = p_promotion;
  perform app.audit(p_company, 'promocion.activar', 'promotions', p_promotion::text, null,
                    jsonb_build_object('kind', v_promo.kind, 'value', v_promo.value));
end;
$$;

-- ---------------------------------------------------------------------
-- 4. RPC que la app puede llamar (todo lo demás queda cerrado).
-- ---------------------------------------------------------------------
grant execute on function
  public.confirm_sale(uuid, uuid, jsonb),
  public.void_sale(uuid, uuid, text, uuid),
  public.open_cash_session(uuid, uuid, jsonb),
  public.close_cash_session(uuid, uuid, jsonb),
  public.review_cash_session(uuid, uuid, uuid),
  public.register_cash_movement(uuid, uuid, jsonb),
  public.confirm_purchase_receipt(uuid, uuid, jsonb),
  public.confirm_supplier_invoice(uuid, uuid, jsonb),
  public.register_payment(uuid, uuid, jsonb),
  public.confirm_inventory_document(uuid, uuid, jsonb),
  public.request_approval(uuid, text, text, uuid, jsonb, numeric, numeric, text),
  public.decide_approval(uuid, boolean, text),
  public.set_role_limit(uuid, text, text, numeric, text),
  public.set_member(uuid, uuid, text, boolean, timestamptz),
  public.close_period(uuid, smallint, smallint),
  public.activate_promotion(uuid, uuid, uuid)
to authenticated;
