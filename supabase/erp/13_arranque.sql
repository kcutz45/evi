-- =====================================================================
-- 13_arranque.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Datos fijos (roles, permisos, unidades) y la creación de
--            una empresa lista para trabajar: ubicaciones, plan de
--            cuentas, cajón, lista de precios, consumidor final y
--            límites iniciales del Gerente.
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3.1 (límites confirmados el
--            2 de diciembre de 2026) y §3.3-3.4 (ubicaciones y cuentas
--            que el motor necesita).
--
-- DEPENDE DE: 01 a 12.
-- USADO EN:   la pantalla "Nueva empresa" del Dueño.
-- =====================================================================

insert into public.units (code, name, kind, decimals) values
  ('unidad', 'Unidad', 'conteo', 0),
  ('par', 'Par', 'conteo', 0),
  ('tableta', 'Tableta', 'conteo', 0),
  ('capsula', 'Cápsula', 'conteo', 0),
  ('sobre', 'Sobre', 'conteo', 0),
  ('frasco', 'Frasco', 'conteo', 0),
  ('libra', 'Libra', 'peso', 3),
  ('gramo', 'Gramo', 'peso', 0),
  ('mililitro', 'Mililitro', 'volumen', 0);

insert into public.roles (code, name, description) values
  ('dueno', 'Dueño', 'Ve y decide todo en todas las empresas'),
  ('gerente', 'Gerente', 'Uno por empresa; autoriza dentro de sus límites'),
  ('vendedor', 'Vendedor', 'Vende y cobra'),
  ('cajero', 'Cajero', 'Abre, cierra y mueve efectivo de la caja'),
  ('bodeguero', 'Bodeguero', 'Recibe, traslada y cuenta mercadería'),
  ('contador', 'Contador', 'Solo lectura y reportes'),
  ('regente', 'Regente', 'Farmacia: recetas, lotes y alertas sanitarias');

insert into public.permissions (code, description) values
  ('venta.confirmar', 'Confirmar ventas'),
  ('venta.anular', 'Anular ventas del turno abierto'),
  ('caja.abrir', 'Abrir caja'),
  ('caja.cerrar', 'Cerrar caja (conteo a ciegas)'),
  ('caja.cuadrar', 'Cuadrar la caja de otro'),
  ('caja.movimiento', 'Entradas y salidas de efectivo'),
  ('compra.recibir', 'Recibir mercadería'),
  ('compra.facturar', 'Registrar facturas de proveedor'),
  ('cobro.registrar', 'Registrar cobros a clientes'),
  ('pago.registrar', 'Registrar pagos a proveedores'),
  ('inventario.inicial', 'Cargar inventario inicial'),
  ('inventario.ajustar', 'Ajustes, mermas y bloqueo de lotes'),
  ('inventario.trasladar', 'Traslados entre ubicaciones'),
  ('inventario.contar', 'Conteos físicos'),
  ('catalogo.editar', 'Productos, presentaciones y códigos'),
  ('clientes.editar', 'Clientes'),
  ('proveedores.editar', 'Proveedores'),
  ('precios.editar', 'Precios y listas'),
  ('promociones.editar', 'Promociones'),
  ('config.editar', 'Ubicaciones, cajas y cuentas'),
  ('autorizacion.decidir', 'Aprobar o rechazar autorizaciones'),
  ('bitacora.ver', 'Ver la bitácora'),
  ('reportes.ver', 'Ver reportes');

insert into public.role_permissions (role_code, permission_code)
select 'dueno', code from public.permissions
union all
select 'gerente', code from public.permissions
union all
select r, p from (values
  ('vendedor', 'venta.confirmar'), ('vendedor', 'caja.abrir'), ('vendedor', 'caja.cerrar'),
  ('vendedor', 'cobro.registrar'), ('vendedor', 'clientes.editar'),
  ('cajero', 'venta.confirmar'), ('cajero', 'caja.abrir'), ('cajero', 'caja.cerrar'),
  ('cajero', 'caja.movimiento'), ('cajero', 'cobro.registrar'),
  ('bodeguero', 'compra.recibir'), ('bodeguero', 'inventario.trasladar'), ('bodeguero', 'inventario.contar'),
  ('bodeguero', 'catalogo.editar'),
  ('contador', 'reportes.ver'), ('contador', 'bitacora.ver'),
  ('regente', 'venta.confirmar'), ('regente', 'inventario.ajustar'), ('regente', 'catalogo.editar'),
  ('regente', 'reportes.ver')) as x(r, p);

-- ---------------------------------------------------------------------
-- Perfil automático al registrarse un usuario.
-- ---------------------------------------------------------------------
create or replace function app.on_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.user_profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_erp after insert on auth.users
  for each row execute function app.on_new_user();

-- Cuentas que ya existían (proyecto reutilizado): también tienen perfil.
insert into public.user_profiles (id, full_name)
select id, coalesce(raw_user_meta_data->>'full_name', '') from auth.users
on conflict do nothing;

-- Asignar al Dueño. NO se expone a la app: se corre una sola vez desde
-- el SQL Editor de Supabase (como postgres), con el correo del Dueño.
-- Así nadie que se registre antes puede adueñarse del sistema.
create or replace function app.set_owner(p_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid;
begin
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then
    perform app.fail('USUARIO_NO_EXISTE', 'el Dueño debe registrarse primero');
  end if;
  if exists (select 1 from public.user_profiles where is_owner and id <> v_user) then
    perform app.fail('YA_HAY_DUENO');
  end if;
  insert into public.user_profiles (id, is_owner) values (v_user, true)
  on conflict (id) do update set is_owner = true;
  perform app.audit(null, 'dueno.asignar', 'user_profiles', v_user::text);
end;
$$;

-- ---------------------------------------------------------------------
-- Empresa nueva, lista para vender.
-- ---------------------------------------------------------------------
create or replace function app.bootstrap_company(p_company uuid, p_line text)
returns void language plpgsql set search_path = '' as $$
declare
  v_cash_acc  uuid;
  v_money     uuid;
  v_store     uuid;
  v_lim       numeric[];
begin
  insert into public.locations (company_id, code, name, kind, system_key, is_sellable) values
    (p_company, 'TIENDA', 'Tienda', 'interna', null, true),
    (p_company, 'BODEGA', 'Bodega', 'interna', null, false),
    (p_company, 'CUARENTENA', 'Cuarentena', 'cuarentena', 'cuarentena', false),
    (p_company, 'PROV', 'Proveedores', 'proveedor', 'proveedores', false),
    (p_company, 'CLI', 'Clientes', 'cliente', 'clientes', false),
    (p_company, 'PERD', 'Pérdidas', 'perdida', 'perdidas', false),
    (p_company, 'AJU', 'Ajustes de inventario', 'ajuste', 'ajuste', false),
    (p_company, 'TRAN', 'En tránsito', 'transito', 'transito', false),
    (p_company, 'PROD', 'Armado', 'produccion', 'produccion', false);

  insert into public.ledger_accounts (company_id, code, name, kind, system_key) values
    (p_company, '1101', 'Caja', 'activo', 'caja'),
    (p_company, '1102', 'Bancos', 'activo', 'bancos'),
    (p_company, '1103', 'Bóveda', 'activo', 'boveda'),
    (p_company, '1201', 'Clientes (por cobrar)', 'activo', 'cxc'),
    (p_company, '1202', 'Por cobrar a empresas hermanas', 'activo', 'cxc_intercompania'),
    (p_company, '1301', 'Inventario', 'activo', 'inventario'),
    (p_company, '1401', 'IVA por cobrar', 'activo', 'iva_credito'),
    (p_company, '2101', 'Proveedores (por pagar)', 'pasivo', 'cxp'),
    (p_company, '2102', 'Recepciones por facturar', 'pasivo', 'recepciones_por_facturar'),
    (p_company, '2103', 'IVA por pagar', 'pasivo', 'iva_debito'),
    (p_company, '2201', 'Por pagar a empresas hermanas', 'pasivo', 'cxp_intercompania'),
    (p_company, '3101', 'Capital inicial', 'patrimonio', 'patrimonio_inicial'),
    (p_company, '3102', 'Aportes del dueño', 'patrimonio', 'aportes'),
    (p_company, '4101', 'Ventas', 'ingreso', 'ventas'),
    (p_company, '5101', 'Costo de ventas', 'costo', 'costo_ventas'),
    (p_company, '5102', 'Diferencias en compras', 'costo', 'diferencia_compras'),
    (p_company, '5103', 'Ajustes de inventario', 'costo', 'ajustes_inventario'),
    (p_company, '5104', 'Pérdidas de inventario', 'costo', 'perdidas_inventario'),
    (p_company, '6101', 'Gastos varios', 'gasto', 'gastos_varios'),
    (p_company, '6102', 'Diferencias de caja', 'gasto', 'diferencias_caja');

  v_cash_acc := app.account_id(p_company, 'caja');
  insert into public.money_accounts (company_id, name, kind, ledger_account_id)
  values (p_company, 'Cajón', 'efectivo', v_cash_acc) returning id into v_money;
  select id into v_store from public.locations where company_id = p_company and code = 'TIENDA';
  insert into public.cash_registers (company_id, name, money_account_id, location_id)
  values (p_company, 'Caja 1', v_money, v_store);

  insert into public.price_lists (company_id, name, is_default) values (p_company, 'Público', true);
  insert into public.customers (company_id, nit, name) values (p_company, 'CF', 'Consumidor final');

  -- Límites del Gerente: descuento %, devolución Q, pago proveedor Q, promoción %, merma Q.
  v_lim := case p_line
    when 'abarroteria' then array[5, 200, 2000, 10, 100]
    when 'granos'      then array[3, 300, 5000, 5, 200]
    when 'calzado'     then array[10, 500, 5000, 20, 300]
    else                    array[3, 200, 2000, 5, 100]     -- plantilla "Gerente nuevo"
  end;
  insert into public.role_limits (company_id, role_code, limit_key, value) values
    (p_company, 'gerente', 'descuento_pct', v_lim[1]),
    (p_company, 'gerente', 'devolucion_monto', v_lim[2]),
    (p_company, 'gerente', 'pago_proveedor_monto', v_lim[3]),
    (p_company, 'gerente', 'promocion_pct', v_lim[4]),
    (p_company, 'gerente', 'merma_monto', v_lim[5]),
    -- El Vendedor: la mitad del descuento; lo demás lo pide.
    (p_company, 'vendedor', 'descuento_pct', v_lim[1] / 2);
end;
$$;

create or replace function public.create_company(p_code text, p_name text, p_nit text, p_business_line text,
                                                 p_legal_name text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform app.require_owner();
  insert into public.companies (code, name, legal_name, nit, business_line)
  values (upper(trim(p_code)), trim(p_name), p_legal_name, upper(trim(p_nit)), p_business_line)
  returning id into v_id;
  perform app.bootstrap_company(v_id, p_business_line);
  insert into public.company_members (company_id, user_id, role_code) values (v_id, auth.uid(), 'dueno');
  perform app.audit(v_id, 'empresa.crear', 'companies', v_id::text, null,
                    jsonb_build_object('code', p_code, 'name', p_name, 'rubro', p_business_line));
  return v_id;
end;
$$;

revoke execute on function app.set_owner(text) from public, anon, authenticated;
revoke execute on function public.create_company(text, text, text, text, text) from public, anon;
grant execute on function public.create_company(text, text, text, text, text) to authenticated;
