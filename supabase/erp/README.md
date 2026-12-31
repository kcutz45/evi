# Base de datos del ERP (EVI 3.0)

Reestructuración completa de la base de datos para pasar de EVI personal a un ERP multiempresa
(abarrotería, granos, calzado y farmacia). El diseño sale de [`docs/ERP_ESTUDIO.md`](../../docs/ERP_ESTUDIO.md).

> ⚠️ **Decisión del 2 de diciembre de 2026:** el ERP se instala sobre el mismo proyecto de Supabase de
> EVI personal, **sin respaldo** (sus datos eran de prueba). `00` borra todo lo de `public`, `analytics`
> y el ERP anterior; las cuentas de `auth.users` se conservan y reciben su perfil en `13`.
> Para instalar de una vez, juntá `begin;` + 00…13 + `commit;` en un solo script: si algo falla, no
> queda nada a medias. Se puede volver a correr y deja la base limpia otra vez.

## Orden de aplicación

En el SQL Editor de Supabase, un archivo a la vez y en este orden:

| # | Archivo | Qué crea |
|---|---|---|
| 00 | `00_reset_evi_personal.sql` | **Destructivo.** Borra todo `public` (tablas, vistas, funciones, tipos), `analytics`, `app` y el rol `looker_readonly` |
| 01 | `01_base.sql` | Empresas, perfiles, roles, membresías, límites, periodos, numeración, bitácora, autorizaciones, claves de intento |
| 02 | `02_catalogo.sql` | Unidades, categorías, productos (6 tipos), variantes, presentaciones versionadas, códigos de barras, cajas surtidas |
| 03 | `03_inventario.sql` | Ubicaciones, lotes, existencias, Kardex, costos (promedio y PEPS), cajas abiertas, ajustes, conteos |
| 04 | `04_terceros_precios.sql` | Clientes, proveedores, listas de precios con escalas, promociones, cupones |
| 05 | `05_dinero.sql` | Plan de cuentas, cuentas de dinero, libro de partida doble, cajas y turnos, arqueos |
| 06 | `06_compras.sql` | Órdenes, recepciones, facturas de proveedor, notas de crédito, pagos y abonos |
| 07 | `07_ventas.sql` | Ventas con 4 estados, líneas, componentes de caja surtida, venta dividida, recetas, devoluciones |
| 08 | `08_operacion.sql` | Jornadas de granos, liquidación, reglas de venta dividida, entre empresas, gastos, FEL, alertas y destrucción |
| 09 | `09_motor.sql` | Funciones internas: permisos, límites, numeración, idempotencia, autorizaciones, Kardex, libro |
| 10 | `10_rpc_ventas_caja.sql` | RPC: confirmar y anular venta, abrir, cerrar y cuadrar caja, movimientos de efectivo |
| 11 | `11_rpc_compras_inventario.sql` | RPC: recepción, factura de proveedor, pagos y cobros, inventario, autorizaciones, administración |
| 12 | `12_seguridad.sql` | RLS en todas las tablas, permisos por columna, sin DELETE |
| 13 | `13_arranque.sql` | Roles, permisos, unidades, creación de empresa lista para vender |
| 14 | `14_rpc_catalogo.sql` | RPC `create_product`: producto, variante, presentaciones, códigos y precio, todo o nada |
| 15 | `15_unidades.sql` | Catálogo de unidades para todo giro: conteo, peso, volumen, largo, área y tiempo, con orden |
| 16 | `16_rpc_precios.sql` | RPC `set_prices` (escalas por lista, con historia) y `save_price_list` (listas Público, Mayorista…) |
| 17 | `17_rpc_categorias.sql` | RPC `save_category` (dos niveles, sin repetir, archivar en cascada) y `set_product_category` |
| 18 | `18_rpc_codigos_etiquetas.sql` | RPC `add_barcode` (del fabricante o interno EV000001), `remove_barcode` (cierra con fecha) y `record_labels` |
| 19 | `19_rpc_lotes_pendientes.sql` | RPC `complete_lot`: anotar después el código y el vencimiento de un lote que entró pendiente (PEND-…) |
| 20 | `20_proveedor_regimen.sql` | `suppliers.tax_regime`: régimen general o pequeño contribuyente (la recepción se anota con IVA y se guarda sin IVA si es general) |
| 21 | `21_compra_simple.sql` | Proveedor «sin factura», `supplier_invoices.doc_kind` (factura, recibo, sin documento), `confirm_supplier_invoice` con tipo y RPC `complete_supplier_document` (número pendiente PEND-…) |
| 22 | `22_cuentas_dinero.sql` | RPC `create_money_account` (cuenta de banco o caja chica con su cuenta del libro y saldo inicial) y `money_account_balances` (saldo de cada cuenta) |
| 23 | `23_corregir_saldo.sql` | RPC `set_money_account_balance`: corrige el saldo de una cuenta de dinero al monto real (la diferencia va a capital inicial) |
| 24 | `24_movimientos_dinero.sql` | Tabla `money_movements` y RPC `register_money_movement`: cada cambio en una cuenta de dinero lleva motivo (cargos del banco, gasto, aporte o retiro del dueño, intereses, faltante, sobrante, traslado, cuadre al empezar). Quita la corrección sin motivo de la 23 |
| 25 | `25_reporte_contador.sql` | RPC `accountant_month_report` (permiso `reportes.ver`): libro de compras con IVA, ventas, IVA del mes, movimientos de dinero por motivo, pagos a proveedores y saldos al cierre, en un jsonb |
| 26 | `26_corregir_iva_compra.sql` | RPC `correct_supplier_invoice_vat`: separa el IVA (12 %) de una factura de régimen general que se guardó sin él; asiento de ajuste IVA crédito / diferencia en compras en la fecha de la factura, con motivo en la bitácora |
| 27 | `27_anular_compra.sql` | Permiso `compra.anular` (Dueño y Gerente) y RPC `void_supplier_invoice`: anula una compra con motivo, revierte su asiento, sus ajustes de IVA (26) y los pagos hechos solo a ella, en la fecha original (el mes debe estar abierto). La mercadería se queda y la recepción vuelve a quedar sin registrar |
| 28 | `28_anular_entrega.sql` | `supplier_invoices.voided_by`; RPC `void_purchase_receipt` (anula una entrega sin compra: la mercadería vuelve al proveedor consumiendo su propia capa de costo; falla si ya se vendió o movió) y `void_purchase` (anula la compra y, si la mercadería no se queda, también sus entregas). Trigger que impide ligar una compra a una entrega anulada. La app ya no llama `void_supplier_invoice` directo |
| 29 | `29_dias_pedido.sql` | `suppliers.order_mode` (preventista, mensaje, mercado), `order_days` (días ISO), `delivery_lag`, `every_weeks` y `cycle_start`, con grant de update: base del calendario de pedidos |
| 30 | `30_pedidos.sql` | Permiso `compra.pedir` (Dueño, Gerente, Bodeguero); RPC `confirm_purchase_order` (pedido PE-000001 ya confirmado) y `close_purchase_order` (cerrado o anulado, con motivo). Triggers: la entrega solo apunta a un pedido abierto del mismo proveedor y a sus líneas (misma presentación y variante); el estado del pedido sale de `qty_received` al recibir o anular. Vuelve a crear `app.void_receipt` (28) para bloquear el pedido antes que el inventario y devolver lo recibido sumado por línea. Bonificaciones pedidas: `is_bonus` y `bonus_of` en `purchase_order_lines` (a Q0, cuelgan de la línea pagada; no cuentan para el estado). Se puede volver a correr completo |
| 31 | `31_punto_venta.sql` | RPC `pos_lookup` (buscar para vender por código o texto: presentación, variante, existencia en la ubicación de la caja y escalas calculadas con `app.list_price`), `cash_session_summary` (la caja, su turno y los turnos por cuadrar; quien abrió el turno no recibe fondo, efectivo cobrado ni movimientos: cierre a ciegas) y nueva `review_cash_session` (el Dueño puede cuadrar su propia caja; se quita la restricción `cash_sessions_reviewer`). Índices del turno. Se puede volver a correr completo |
| 32 | `32_venta_por_madre.sql` | Venta por producto madre: `locations.pick_order` (orden de recorrido de bodegas), `products.pos_scan_presentation_id` (forma habitual al escanear). Nueva `app.sale_issue_line` con `components` por sabor y bodega (surtidas mezclan sabores; cerradas, uno solo; la suma debe dar la cantidad base), `app.sellable_location`, `app.pos_product_json` y RPC `pos_search` (madre con presentaciones, escalas, sabores y existencia por bodega) y `set_pos_scan_presentation` (permiso `catalogo.editar`, con bitácora). Revisado por `database-reviewer`. Se puede volver a correr completo |
| 33 | `33_combos.sql` | Combos: `promotions.combo_mode` (`regalo` \| `precio`), `gift_qty`, `gift_stock` (cupo de regalos), `promotion_items.role` (`paga` \| `regalo`), `sale_lines.combo_role`. Reemplaza `app.sale_add_line` (regalo a Q0 y combo de precio sin aprobación de bajo costo ni descuento manual). Trigger en `sales` revisa el combo al confirmar (completo, cupo, topes, total) y devuelve el cupo al anular. RPC `save_combo`, `set_combo_status`, `adjust_combo_gifts`, `list_combos`, `pos_combos` (con la caja: combos, productos y orden de bodegas). Activar y sumar regalos: solo el Dueño (trigger `promotions_combo_guard`). Los combos ya no se insertan directo (policies). Revisado por `database-reviewer`. Se puede volver a correr |
| 34 | `34_correcciones_venta.sql` | Correcciones: activar combos y sumar regalos al cupo lo puede el Dueño de la empresa (`app.require_company_owner`, con `app.is_company_owner`), no solo el dueño general. Escala por producto madre: `confirm_sale` pone `scale_qty` (suma de las líneas sin promoción de la misma presentación) y `app.sale_add_line` busca el precio con esa cantidad, igual que la pantalla. `accountant_month_report` devuelve `regimen` del proveedor (sin «Sin IVA · Corregir» en Pequeño Contribuyente). Se puede volver a correr |
| 35 | `35_cierre_a_ciegas.sql` | Cierre de caja a ciegas en la base. Supervisa la caja (`app.sees_cash`): Dueño de la empresa, `caja.cuadrar` o `reportes.ver`. Los demás ven solo ventas y devoluciones de su turno abierto (`app.cash_row_visible`); no leen pagos, movimientos de efectivo, turnos cerrados, conteos, libro contable, liquidaciones del día, gastos del cajón ni autorizaciones de diferencia. Formas de pago sin montos con `sale_payment_methods` y pagos de un ticket con `sale_ticket_payments`. `close_cash_session` devuelve solo `contado` a quien no supervisa. Se puede volver a correr |
| 36 | `36_miembros.sql` | Equipo de la empresa desde la app (/miembros): `list_company_members`, `add_company_member` (por correo de una cuenta confirmada; la persona se registra sola) y `set_company_member_active` (desactivar o reactivar un rol; reactivar quita el vencimiento). Lo maneja el Dueño de la empresa; el rol «dueno» solo el dueño general; nadie se quita su propio rol de Dueño. Se puede volver a correr |
| 37 | `37_personal_pin.sql` | Personal de tienda con teléfono y PIN de 6 dígitos (sin correo) y permisos extra por persona. `member_permission_grants` cuenta en `app.has_permission` y `app.sees_cash` (solo con un rol vigente); `set_member_permission`; `list_company_members` con teléfono, personal y permisos. La cuenta la crea la ruta `/api/erp/personal` con la llave de servicio, después de `staff_check_create`/`staff_check_manage` con la sesión del Dueño; pertenece a la empresa que la creó (`evi_company`) y solo esa le da roles (`add_staff_member`) y le cambia el PIN. `add_company_member` ya no acepta cuentas de personal. Correr **después** de 09, 35 y 36 (si se vuelven a correr, correr este otra vez). Se puede volver a correr |
| 38 | `38_fiado_clientes.sql` | Fiado a clientes (Fase 5): `set_customer_credit` (límite, plazo y bloqueo; solo el Dueño, también por trigger); `customer_accounts` y `customer_statement` (deuda por ventas; el cajero ve abonos sin montos); `register_customer_payment` (abono a la venta más vieja; efectivo al turno abierto de quien cobra; clave de intento); `save_customer` (clientes con o sin NIT, se completan después); `list_approvals` para Pendientes. Redefine `confirm_sale` de 34: se fía a clientes con nombre aunque no tengan NIT, nunca al «Consumidor final» genérico, y solo con límite (`SIN_CREDITO`). Correr **después** de 34, 35 y 37 (si se vuelve a correr 34, correr este otra vez). Se puede volver a correr |
| 39 | `39_cuentas_por_pagar.sql` | Cuentas por pagar a proveedores (Fase 5): `supplier_payables` (deuda por proveedor, vencido, vence en 7 días, antigüedad) y `supplier_statement` (documentos abiertos y pagos); `pay_supplier` (un pago a uno o varios documentos, repartido del que vence antes o a mano; efectivo de una caja con turno abierto queda en el turno de quien paga, `CAJA_DE_OTRO` si es de otra persona; sin límite para el Dueño de la empresa, arriba del límite `NECESITA_PERMISO`); `request_supplier_payment_approval` (pide la autorización con la misma clave y contenido); `void_supplier_payment` (solo el Dueño, con motivo, no si el turno cerró). Redefine `app.session_detail` de 31 con `pagos_proveedores` (si se vuelve a correr 31, correr este otra vez). Se puede volver a correr |
| 40 | `40_orden_estado_cuenta_proveedor.sql` | Fija el orden de las facturas con saldo en `supplier_statement` (de la que vence antes a la que vence después, `WITH ORDINALITY` sobre `app.supplier_open_invoices`): es el orden con que `pay_supplier` reparte y con que la app muestra el reparto. Solo redefine esa función; si se vuelve a correr 39, correr este otra vez. Se puede volver a correr |
| 42 | `42_resumen_turno_a_ciegas.sql` | Cierre a ciegas en el resumen del turno: sin detalle (quien abrió el turno y no es el Dueño, o el cajero en la caja de otro), `app.session_report` manda `total` en null y `lista`, `ventas` y `anuladas` solo con las ventas que esa persona puede leer (todas si abrió el turno; si no, las que registró). Solo redefine esa función de 31; si se vuelve a correr 31, correr este otra vez. Se puede volver a correr |
| 43 | `43_panel_hoy.sql` | Panel «Hoy»: `today_panel(p_company)` devuelve las ventas de hoy, ayer a esta hora, el mes contra el mes pasado a la misma fecha, las ventas por día y lo más vendido hoy (solo con `reportes.ver`), y lo que hay que hacer hoy según el permiso: productos bajo el mínimo (`compra.pedir`), pedidos que llegan o están atrasados (`compra.recibir`), cobros vencidos (`cobro.registrar`), facturas por pagar en 7 días (`pago.registrar`) y si tenés turno abierto, sin montos (`caja.abrir`). Solo lee. Se puede volver a correr |
| 44 | `44_reporte_ventas.sql` | Reporte de ventas: `sales_report(p_company, p_desde, p_hasta)` (máx. 367 días, `reportes.ver`) devuelve total, costo, cantidad de ventas, anuladas, ventas por día y por hora, y los 50 productos que más vendieron con unidades, total y costo. Separado del reporte para el contador (25). Solo lee. Se puede volver a correr |
| 45 | `45_variantes_y_costo_estimado.sql` | Variantes una por una: `save_variant(p_company, p_key, p_payload)` crea o corrige una variante (sabor) con sus códigos de barras y su precio propio por presentación en la lista principal (`catalogo.editar`; el precio pide `precios.editar`); `main_name` le pone nombre a la primera. `set_estimated_cost(p_company, p_product, p_cost)` pone el costo estimado por unidad base mientras no haya existencia (`precios.editar`); la primera compra lo reemplaza. Se puede volver a correr |
| 46 | `46_panel_v2.sql` | Panel nuevo: `today_panel` suma `dinero` (saldo de cada cuenta del libro y efectivo esperado del turno abierto, `config.editar`), `recibido` (entregas confirmadas hoy con su valor como en el papel, IVA solo a proveedores de régimen general, `compra.recibir`), `tareas.deuda_total` (`pago.registrar`) y `tareas.fiado_total` (`cobro.registrar`), y `preferencia` (orden y bloques ocultos de quien pregunta). Tabla nueva `panel_preferences` (cada quien lee la suya) y `save_panel_preferences(p_company, p_layout)` con solo claves conocidas. Prueba: `tests/panel.mjs`. Se puede volver a correr |
| 57 | `57_unidades_sueltas.sql` | **Corrido el 28-dic-2026.** Unidades sueltas junto a un fardo: `unit_mode` «pedido» (precio proporcional del fardo) o «aparte» (menudeo). Rehace `confirm_sale`, `sale_add_line` y `sale_scale_qty`; va antes que el 58. Pruebas en `tests/unidades_sueltas.mjs` |
| 59 | `59_precio_minimo.sql` | **Corrido el 28-dic-2026.** Rehace `app.sale_add_line`: se puede cobrar más que la lista y nunca menos que el costo (`VENTA_BAJO_COSTO`), tampoco con autorización ni siendo Dueño. No necesita el 58. Si se vuelve a correr 34 o 57, hay que correrlo otra vez. Pruebas en `tests/precio_minimo.mjs` |
| 60 | `60_compra_en_ruta.sql` | **Corrido el 28-dic-2026.** Comprar hoy y recibir después: `confirm_route_purchase` (pedido con su compra), `review_purchase_order` (revisar contra el ticket; permiso nuevo `compra.revisar`, también para Cajero) y `purchase_order_tracking` (quién compró, quién revisó, cuánto se pagó). Rehace `confirm_purchase_receipt` y `close_purchase_order`: si se vuelve a correr 11 o 30, hay que correrlo otra vez. No necesita el 58 ni el 59. Pruebas en `tests/compra_en_ruta.mjs` |
| 61 | `61_faltantes_proveedor.sql` | **Corrido el 28-dic-2026.** Lo que se compró y no llegó, por producto: `settle_purchase_shortage` (baja la deuda y deja saldo a favor, devuelve dinero o pérdida), `void_purchase_shortage`, `apply_supplier_credit` y `supplier_shortages`. Permiso `compra.anular`. Rehace `app.route_pending_value`, `app.refresh_order_status` y `purchase_order_tracking`: si se vuelve a correr 30 o 60, hay que correrlo otra vez; si se vuelve a correr 24, también. El reporte del contador (25/34) todavía no resta notas de crédito. Pruebas en `tests/faltantes_proveedor.mjs` |
| 62 | `62_cotizar_despues.sql` | **Corrido el 28-dic-2026.** Lista de compra del día: `quote_later` (dejar para cotizar con el costo que dio el proveedor), `quote_later_remove` y `quote_later_list`. La usan quienes piden o reciben compras. Sale sola al comprar o pedir el producto (disparadores en `purchase_order_lines` y `purchase_receipt_lines`). No mueve inventario ni dinero. No necesita el 58. Pruebas en `tests/cotizar_despues.mjs` |
| 63 | `63_pedido_visitador.sql` | Corrido el 29-dic-2026. Pedido con visitador: se arma por partes (`save_order_draft`, `order_drafts`, `discard_order_draft`), se envía con visitador y fecha de pago (`send_purchase_order`) y se consulta lo acordado (`order_agreements`). Permiso `compra.pedir`; lo acordado lo ve cualquier miembro. No mueve inventario ni dinero ni cambia pedidos anteriores. Necesita 30, 50 y 60; no necesita el 58. Prueba: `tests/pedido_visitador.mjs`. |
| 64 | `64_nota_credito_pendiente.sql` | **Pendiente de correr.** Nota de crédito que el proveedor debe por un faltante: `pending_credit_notes` (cuáles faltan y su plazo) y `set_shortage_credit_note` (registrar el número o anotar que no la dará). Ver: Dueño, `pago.registrar` o `compra.anular`; registrar: `compra.anular`. Solo agrega una columna; no mueve deuda, saldo ni libro. Necesita el 61. Prueba: `tests/nota_credito_pendiente.mjs`. |
| 65 | `65_costo_como_factura.sql` | Corrido; comprobado en la base el 29-dic-2026. El costo se guarda como viene en la factura, sin separar IVA (`cost_as_paid` en líneas de pedido y recepción). No cambia lo ya guardado. Copia funciones de 30, 46, 49 y 60: si se vuelven a correr, correr este otra vez. No necesita el 58 ni el 64. Prueba: `tests/costo_como_factura.mjs`. |
| 66 | `66_cada_quien_su_negocio.sql` | Corrido por el dueño el 29-dic-2026. El acceso sale solo del equipo de cada empresa, también para el dueño general. **Antes, correr `revisiones/a_que_empresas_entro.sql`** (solo lee): a las que digan «No figura» ya no entra. No necesita el 58, el 64 ni el 65. Si se vuelve a correr 09, 31, 35, 37, 47 o 48, correr este otra vez. Prueba: `tests/cada_quien_su_negocio.mjs`. |
| 67 | `67_solicitar_fondos.sql` | Corrido; comprobado en la base el 29-dic-2026. Los pagos a proveedores y las salidas de caja ya no pasan de lo que hay; quien paga solicita fondos (`request_funds`) y el Dueño elige de qué cuenta salen (`approve_funds`). Los traslados al cajón cuentan en el turno abierto. No cambia lo ya guardado. Copia funciones de 10, 24, 38, 39 y 48: si se vuelven a correr, correr este otra vez. No necesita el 58, el 64 ni el 65. Prueba: `tests/solicitar_fondos.mjs`. |
| 68 | `68_gastos.sql` | Corrido; comprobado en la base el 30-dic-2026. Gastos fijos, variables y otros: `register_expense`, `void_expense` (solo Dueño), `save_recurring_expense`, `expenses_month`, `recurring_expenses_due`; permiso `gasto.registrar` (Dueño y Gerente). Crea 11 categorías por empresa. Cierra la lectura de `expenses`, que antes veía todo el equipo. Necesita el 67. Pruebas en `tests/gastos.mjs`. Se puede volver a correr |
| 69 | `69_sueldos.sql` | Corrido; comprobado en la base el 30-dic-2026. Empleados y sueldos por día, quincena o mes: `save_employee`, `mark_employee_day`, `pay_employee` (pago o adelanto), `void_payroll_payment` (solo Dueño), `payroll_board`, `employee_payments`; permisos `sueldo.pagar` (Dueño) y `sueldo.asistencia` (Gerente, sin montos). Tablas cerradas. Vuelve a crear `expenses_month` y `expenses_read` del 68 para ocultar sueldos: **si se corre el 68 otra vez, correr este después**. Necesita el 68. Pruebas en `tests/sueldos.mjs`. Se puede volver a correr |
| 70 | `70_entrada_salida.sql` | Corrido; comprobado en la base el 30-dic-2026. Entrada y salida del empleado con ubicación, y pago por hora: `register_attendance`, `my_attendance`, `confirm_payroll_receipt` (cada quien lo suyo), `set_work_place` (Dueño), `fix_shift` (con motivo). Tablas cerradas `work_places`, `work_shifts`, `work_checks`. Vuelve a crear funciones del 69: **si se corre el 69 otra vez, correr este después**. Necesita el 69. Pruebas en `tests/entrada_salida.mjs`. Se puede volver a correr |
| 71 | `71_ubicacion_precisa.sql` | Corrido; comprobado en la base el 30-dic-2026. Radio del negocio de 5 a 20 m, margen por la señal de 10 m como máximo, y una señal de más de 50 m de error ya no cuenta como «dentro». Cambiar los metros no pide volver a fijar el lugar. Si se corre el 70 otra vez, correr este después. |
| 72 | `72_dinero_seguro.sql` | Corrido; comprobado en la base el 31-dic-2026. Pagos solo por sus funciones, una entrega con una sola compra, devoluciones hasta lo pagado en dinero, saldo al deshacer una devolución, reintento de pago con los mismos datos, y nada entra a un turno que ya cerró. No cambia lo guardado. Si se repite 12, 28, 61 o 67, correr este después. Prueba: `tests/dinero_seguro.mjs` (34) |
| 73 | `73_ver_costos.sql` | Corrido el 31-dic-2026. Permiso «Ver costos», costos y línea de tiempo del producto solo para quien puede verlos, y aviso de precio bajo sin decir el costo. No cierra nada: correr **antes** de publicar la app. Prueba: `tests/ver_costos.mjs`. |
| 74 | `74_cerrar_costos.sql` | Corrido; comprobado en la base el 31-dic-2026. Cierra en la base la lectura de costos, compras y proveedores. Correr **después** de publicar la app que usa el 73. Si se repite 12, 61 o 63, correr este otra vez. Prueba: `tests/ver_costos.mjs`. |
| 75 | `75_permisos_por_persona.sql` | Corrido el 31-dic-2026. Cada permiso de una persona: según su puesto, permitido o quitado. Nadie gana ni pierde nada al correrlo. Correr **antes** de publicar la app que lo usa. Si se repite 37, 47 o 66, correr este otra vez. Prueba: `tests/permisos_persona.mjs`. |
| 76 | `76_ver_inventario.sql` | Corrido el 31-dic-2026. Permiso «Ver inventario», que todos los puestos traen: nadie pierde nada al correrlo. A quien se le quite, la base deja de entregarle existencias y movimientos; el punto de venta sigue mostrando si hay. Correr **antes** de publicar la app que lo usa. Si se repite 12, correr este otra vez. Prueba: `tests/ver_inventario.mjs`. |

Después de aplicar:

1. Registrarte en la app con tu correo y, en el SQL Editor, correr
   `select app.set_owner('tu-correo@ejemplo.com');` para quedar como **Dueño**. La app no puede llamar
   esta función: nadie que se registre por su cuenta puede adueñarse del sistema.
2. Ya como Dueño, desde la app (o el SQL Editor con tu sesión), crear las empresas: `select public.create_company('ABA', 'Abarrotería', '<NIT>', 'abarroteria');` y así con
   `granos`, `calzado` y `farmacia`. Cada una nace con ubicaciones, plan de cuentas, cajón, lista "Público",
   consumidor final y los límites del Gerente confirmados.

## Reglas que la base hace cumplir (no la pantalla)

- **Aislamiento:** cada usuario solo ve las empresas donde es miembro (el Dueño ve todas).
- **Nadie borra nada.** Los documentos se anulan; los maestros se archivan.
- **Documentos solo por RPC:** ventas, compras, pagos, existencias, asientos y bitácora no se pueden
  escribir desde el navegador. La app solo escribe datos maestros (productos, clientes, precios…) y
  con permiso de la acción.
- **Existencia nunca negativa** en tienda, bodega o cuarentena.
- **Lote vencido o bloqueado no se vende**; se despacha primero el lote que vence antes.
- **Libro siempre cuadrado:** un asiento con debe ≠ haber no se puede guardar.
- **Reintentos seguros:** la misma clave de intento devuelve el mismo documento; con otro contenido da error.
- **Numeración sin huecos** por empresa y tipo (V-000001, R-000001…).
- **Autorizaciones atadas a un intento y a su contenido:** si el documento cambia, la aprobación no vale;
  quien pide no aprueba; nadie aprueba más allá de su límite.
- **Bajo costo solo con autorización** (o liquidación por vencimiento aprobada por el Dueño).
- **Mes cerrado** no acepta documentos.

Los errores llegan como `CODIGO: detalle` (ej. `EXISTENCIA_INSUFICIENTE: …`) para que la app los traduzca.

## Pruebas

`tests/run.mjs` levanta un Postgres en memoria (PGlite) con lo mínimo de Supabase (`auth.users`,
`auth.uid()`, roles `anon` y `authenticated`), aplica 01-18 y corre **109 pruebas** de ruptura del estudio
(K01, V01, C08, D01, A01, A03, A05, FA02, FA07, LQ04, LQ06, P03, BC06…).

PGlite no es dependencia del proyecto; se instala aparte:

```powershell
mkdir $env:TEMP\evi-pgtest; cd $env:TEMP\evi-pgtest; npm init -y; npm install @electric-sql/pglite@0.3
```

```powershell
node "<repo>\supabase\erp\tests\run.mjs" "<repo>\supabase\erp"
```

`tests/panel.mjs` carga **01-46** y prueba el Panel (46): dinero, recibido, deudas, permisos por rol y preferencia
(26 pruebas). Se corre igual, desde la carpeta con PGlite.

**Datos de prueba a mano** (`pruebas/`, no son migraciones): `sugerencias_preparar.sql` sube el mínimo de lo que ya
se le compró a cada proveedor a «lo que hay + 12», para ver las sugerencias de Nueva compra y Nuevo pedido; no toca
existencias, ventas ni contabilidad, y guarda el mínimo original en el esquema `prueba` (la API no lo ve).
`sugerencias_deshacer.sql` lo devuelve todo como estaba. Probados con `tests/sugerencias_datos.mjs` (14 pruebas).

**`47_gerentes.sql`** (re-ejecutable): el Gerente maneja a su equipo (permiso `equipo.manejar`) sin poder tocar al Dueño, a
otro Gerente ni a sí mismo, ni dar lo que no tiene; `owner_managers()` para la pantalla Gerentes; y
`login_account_status()` para decir si falló la cuenta o la clave (con tope de consultas).

**`50_visitadores.sql`** (re-ejecutable): tabla `supplier_visitors`, varios visitadores por proveedor (`proveedores.editar`).
**`51_quitar_presentacion.sql`** (re-ejecutable): `remove_presentation`, quita una presentación sin tocar existencia ni historial.

**`55_formato_datos.sql`** (re-ejecutable): cada empresa elige cómo se escriben los nombres (`get_data_format`, `save_data_format`, `preview_data_format`,
pide `config.editar`) y su código interno automático. Rehace `app.next_number` de 09. Prueba: `tests/formato_datos.mjs` (55).

**`54_precio_por_cliente.sql`** (re-ejecutable): lista de precios por cliente (`save_customer` con `lista_precio`, solo quien edita precios),
`confirm_sale` cobra con la lista del cliente y cuenta blísteres + unidades juntas para la escala, y `pos_products`. Reemplaza las versiones
de 38: si se vuelve a correr 34 o 38, correr este otra vez. **Va junto con la app nueva.** Prueba: `tests/precio_cliente.mjs` (14).

**`52_guardar_presentacion.sql`** (re-ejecutable): `save_presentation`, crea una presentación o corrige su nombre y contenido. Si cambia el contenido, cierra la anterior y crea otra: las ventas y compras pasadas no se alteran.
Prueba de ambos: `tests/catalogo_proveedor.mjs`.

**`56_foto_cliente.sql`** (re-ejecutable, no cambia tablas): almacén privado `fotos-clientes` y quién ve o cambia cada foto.
Prueba: `tests/foto_cliente.mjs`.

**`49_reporte_negocio.sql`** (re-ejecutable, solo lectura): `business_report`, el análisis de Reportes (horarios, margen,
categorías, mercadería sin ventas, frecuencias). Pide `reportes.ver`. Prueba: `tests/reportes.mjs`.

**`48_registro.sql`** (re-ejecutable): registro propio (`register_my_company`: correo confirmado, una empresa por persona,
tope de 40 empresas nuevas al día), el Dueño de una empresa sin topes en la suya (antes su tope era 0) y
`getting_started` para la guía de inicio. Se prueba con `tests/registro.mjs` (27 pruebas).

**Empresas de muestra** (`muestras/`, no son migraciones; necesitan 01-47 y un dueño general): `farmacia.sql` (código
`FARMA`) y `abarroteria.sql` (código `ABARR`). Cada uno se pega completo, una sola vez; si algo falla no deja nada a
medias. 47 y las muestras se prueban con `tests/gerentes_muestras.mjs` (64 pruebas).

Lo que PGlite **no** prueba: dos transacciones a la vez (bloqueos reales), Storage, ni la API de Supabase.
Eso se verifica en un proyecto de Supabase de prueba.

## Qué falta (siguientes fases)

Las tablas ya existen; faltan sus RPC:

- **Venta dividida** abarrotería + granos (dos ventas, dos FEL y la deuda entre empresas).
- **Devoluciones** de clientes y **notas de crédito** de proveedores.
- **Entre empresas** (préstamos de mercadería y dinero) y **gastos** con reparto.
- **Jornadas de granos** (habilitar, cargar camión, liquidar).
- **Conteos físicos** y **cajas abiertas** (venta fraccionada de farmacia).
- **FEL** con CARI (etapa 3) y topes de cantidad de la liquidación.
- **Reportes** (vistas de Kardex, estado de cuenta, ventas por día, pendientes del Dueño).
