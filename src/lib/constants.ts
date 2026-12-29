/**
 * constants.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Números y textos de negocio con nombre propio.
 *
 * POR QUÉ EXISTE: Regla anti-spaghetti #5 (cero números mágicos). Si
 *            el negocio decide alertar al 75%, se cambia aquí y en
 *            ningún otro lugar.
 * ---------------------------------------------------------------
 */

// Fracción del presupuesto a partir de la cual se avisa al usuario.
export const BUDGET_ALERT_THRESHOLD = 0.8;

// Fracción a partir de la cual el presupuesto está superado.
export const BUDGET_EXCEEDED_THRESHOLD = 1;

// Dígitos máximos del monto (sin el punto): Q9,999,999.99.
export const MAX_AMOUNT_DIGITS = 9;

// Decimales que acepta un monto en quetzales.
export const AMOUNT_DECIMALS = 2;

// Zona horaria de referencia para "hoy" y "este mes".
export const APP_TIME_ZONE = 'America/Guatemala';

// Horas (0–23) en que el saludo cambia: "Buen día" → "Buenas tardes" → "Buenas noches".
export const HORA_INICIO_TARDE = 12;
export const HORA_INICIO_NOCHE = 19;

// Movimientos que muestra "Últimos movimientos" en el Dashboard (§3).
export const LIMITE_MOVIMIENTOS_RECIENTES = 5;

// "Tus frecuentes" del registro: se miran los últimos N movimientos y
// aparecen hasta FRECUENTES_MAX categorías usadas al menos FRECUENTES_MIN_USOS veces.
export const MOVIMIENTOS_PARA_FRECUENCIA = 100;
export const FRECUENTES_MAX = 3;
export const FRECUENTES_MIN_USOS = 2;

// Milisegundos que se muestra la pantalla "¡Listo!" antes de volver al inicio.
export const REGISTRO_EXITO_MS = 2200;

// ERP (docs/ERP_DISENO.md): el aviso "✓ Listo" de abajo se va solo.
export const AVISO_ERP_MS = 3200;

// Presentaciones que admite un producto nuevo (Unidad, Caja, Fardo…).
export const MAX_PRESENTACIONES = 6;

// Largo de un sabor («Chich BBQ»): cabe en el ticket y en el botón de /vender.
export const MAX_LARGO_SABOR = 40;

// Escalas por cantidad por presentación y lista (16_rpc_precios.sql acepta 10).
export const MAX_ESCALAS = 5;

// Roles que pueden crear y ordenar productos y categorías (catalogo.editar
// en 13_arranque.sql). El Dueño puede todo aunque no tenga rol. «permiso:» = dado
// aparte del rol en Miembros (lib/permisosEquipo.ts).
export const EDITAN_CATALOGO = ['gerente', 'bodeguero', 'regente', 'permiso:catalogo.editar'];
// Roles con permiso inventario.inicial (13_arranque.sql); el Dueño siempre.
export const CARGAN_INVENTARIO = ['gerente', 'permiso:inventario.inicial'];
// inventario.ajustar (ajustes y mermas) e inventario.trasladar.
export const AJUSTAN_INVENTARIO = ['gerente', 'regente', 'permiso:inventario.ajustar'];
export const TRASLADAN_INVENTARIO = ['gerente', 'bodeguero', 'permiso:inventario.trasladar'];
// compra.recibir y proveedores.editar (13_arranque.sql); el Dueño siempre puede.
export const RECIBEN_COMPRAS = ['gerente', 'bodeguero', 'permiso:compra.recibir'];
export const EDITAN_PROVEEDORES = ['gerente', 'permiso:proveedores.editar'];
// compra.facturar: registrar facturas de proveedor.
export const FACTURAN_COMPRAS = ['gerente', 'permiso:compra.facturar'];
// compra.anular (27_anular_compra.sql) y venta.anular (10_rpc_ventas_caja.sql).
export const ANULAN_COMPRAS = ['gerente', 'permiso:compra.anular'];
export const ANULAN_VENTAS = ['gerente', 'permiso:venta.anular'];
// cobro.registrar (13_arranque.sql): cobrar abonos de clientes desde Caja.
export const COBRAN_ABONOS = ['gerente', 'vendedor', 'cajero', 'permiso:cobro.registrar'];
// compra.pedir (30_pedidos.sql): hacer y cerrar pedidos a proveedores.
export const PIDEN_COMPRAS = ['gerente', 'bodeguero', 'permiso:compra.pedir'];
// Cuántos pedidos (los más nuevos) se cargan en la pantalla de Pedidos.
export const PEDIDOS_RECIENTES = 60;
// Topes del historial de ventas y arqueos aprobados en /caja.
export const LIMITE_HISTORIAL_VENTAS = 150;
export const LIMITE_HISTORIAL_TURNOS = 60;
// Ventas por llamada a sale_payment_methods (la base acepta hasta 200; 35_cierre_a_ciegas.sql).
export const LOTE_FORMAS_PAGO = 75;
// Crean y archivan cuentas de dinero (permiso config.editar), además del Dueño.
export const EDITAN_CUENTAS = ['gerente', 'permiso:config.editar'];
// Cuántos movimientos de dinero se ven en la pantalla de cuentas.
export const MOVIMIENTOS_RECIENTES = 30;
// Tope para un movimiento escrito a mano: más que esto casi siempre es un cero de más.
export const MONTO_MAXIMO_MOVIMIENTO = 10_000_000;
// IVA de Guatemala: las facturas traen el total con IVA incluido.
export const TASA_IVA = 0.12;
// Días de crédito que aceptan suppliers.credit_days y customers (38).
export const MAX_DIAS_CREDITO = 180;
// Si el costo nuevo se aleja más que esto del promedio, se avisa (0.25 = 25 %).
export const CAMBIO_COSTO_AVISO = 0.25;
// Movimientos que muestra el Kardex (los más recientes).
export const MAX_KARDEX = 200;
// Resultados del buscador de productos en formularios de inventario.
export const MAX_RESULTADOS_BUSCADOR = 8;
// Por debajo de este margen (% sobre el precio) la ficha avisa "margen bajo".
export const MARGEN_BAJO = 10;

// Etiquetas por código en una sola impresión (18_rpc_codigos_etiquetas.sql).
export const MAX_ETIQUETAS = 500;
// Productos que muestra el buscador de etiquetas antes de pedir más letras.
export const MAX_RESULTADOS_ETIQUETAS = 30;

// Presentaciones con precio que caben en una fila de Productos; el resto sale como "+N".
export const PRESENTACIONES_EN_FILA = 4;
// Motivo de una anulación o corrección: lo pide el servidor (mínimo 5) y queda en la bitácora.
export const MOTIVO_MINIMO = 5;
export const MOTIVO_MAXIMO = 200;
// Días de pedido de un proveedor (29_dias_pedido.sql): mismos topes que la base.
export const DIAS_POR_SEMANA = 7;
export const MAX_DIAS_ENTREGA = 14;
export const MAX_CADA_SEMANAS = 4;
// WhatsApp de un proveedor (wa.me): un teléfono de Guatemala tiene 8 dígitos y se le antepone 502.
export const CODIGO_PAIS_GT = '502';
export const DIGITOS_TELEFONO_GT = 8;
// Con código de país (502 + 8, o uno de fuera) un número tiene al menos 10 dígitos.
export const MIN_DIGITOS_INTERNACIONAL = 10;

// Punto de venta (31_punto_venta.sql). Billetes y monedas de quetzal que se cuentan en la caja, de mayor
// a menor. La base también acepta '0.01', pero en la tienda no se usa (decidido con el dueño).
export const DENOMINACIONES_Q = ['200', '100', '50', '20', '10', '5', '1', '0.50', '0.25', '0.10', '0.05'] as const;
// El buscador del punto de venta empieza a buscar desde esta cantidad de letras (igual que pos_lookup).
export const MIN_LETRAS_BUSQUEDA_VENTA = 2;
// Tope de billetes o monedas de una misma denominación en un conteo (más es casi siempre un dedo de más).
export const MAX_PIEZAS_CONTEO = 9999;
// Tope de una línea del ticket (en presentaciones): más es casi siempre el lector repitiendo.
export const MAX_CANTIDAD_LINEA = 9999;
// Lo más que se pide en un combo (pagadas, regalo o topes): coincide con el \d{1,3} de save_combo.
export const MAX_CANTIDAD_COMBO = 999;
// Productos que muestra el buscador al armar un combo.
export const MAX_RESULTADOS_COMBO = 6;
// Billetes rápidos para «¿con cuánto paga?» en el cobro en efectivo.
export const BILLETES_RAPIDOS = [50, 100, 200];
// Espera después de la última letra antes de buscar por texto (el lector escribe todo de golpe y da Enter).
export const ESPERA_BUSQUEDA_VENTA_MS = 250;
// «coca 5» es cantidad, pero «Agua 500» o «Coca 600» es el tamaño: un número al final sin «x»
// solo es cantidad hasta aquí. Con «x» («coca x500») o al inicio («500 coca») sí cuenta.
export const MAX_CANTIDAD_SUFIJO = 99;
// Centavos en un quetzal: los totales se suman en centavos enteros para no arrastrar decimales.
export const CENTAVOS = 100;

// Ancho total (en unidades del viewBox) de las barras de porcentaje en SVG.
export const ANCHO_BARRA_PORCENTAJE = 100;
// Personal de tienda (37_personal_pin.sql): entra con su teléfono y un PIN de 6 dígitos, sin correo.
export const DIGITOS_PIN = 6;
// Su cuenta usa un correo inventado que nunca recibe nada (.invalid está reservado: no existe en internet).
export const DOMINIO_CORREO_PERSONAL = 'personal.evi.invalid';
// Personas que un mismo aparato recuerda en el inicio de sesión (nombre y teléfono, nunca el PIN).
export const MAX_CUENTAS_DISPOSITIVO = 5;
export const MAX_LARGO_NOMBRE_PERSONAL = 80;
// Tope del código de un rol que llega a /api/erp/personal (los de la base son cortos: «cajero»).
export const MAX_LARGO_CODIGO_ROL = 30;

// Fiado y clientes (38_fiado_clientes.sql: mismos topes que la base).
export const MAX_LARGO_NOMBRE_CLIENTE = 120;
export const MAX_LARGO_TELEFONO_CLIENTE = 30;
export const MAX_LARGO_DIRECCION_CLIENTE = 200;
export const MAX_LIMITE_CREDITO = 9999999;

// Cuentas por pagar (39_cuentas_por_pagar.sql): motivo mínimo para anular un pago (la base pide 5 letras).
export const MOTIVO_MINIMO_ANULAR_PAGO = 5;

// Buscador global del ERP (Ctrl+K): resultados por tipo en «Todos» y con un filtro elegido.
export const RESULTADOS_POR_TIPO_BUSCADOR = 4;
export const RESULTADOS_CON_FILTRO_BUSCADOR = 30;

// Confirmación de transferencias (41_confirmacion_transferencias.sql): mismos topes que la base.
export const MS_POR_DIA = 86_400_000;
export const MOTIVO_MINIMO_NO_LLEGO = 5;
export const MAX_LARGO_NOTA_TRANSFERENCIA = 300;
// Desde cuántos días esperando se avisa en dorado que hay que revisarla.
export const DIAS_AVISO_TRANSFERENCIA = 2;

// Quién ve cada módulo en el menú (13_arranque.sql). El Dueño ve todo.
// venta.confirmar: vender.
export const VENDEN = ['gerente', 'vendedor', 'cajero', 'regente', 'permiso:venta.confirmar'];
// Caja: quien vende abre su turno; el contador revisa turnos y arqueos.
export const USAN_CAJA = [...VENDEN, 'contador'];
// pago.registrar: «Por pagar» a proveedores (39_cuentas_por_pagar.sql).
export const PAGAN_PROVEEDORES = ['gerente', 'permiso:pago.registrar'];
// Desde dónde se vende (config.editar), qué precio lleva cada cliente y quién lo crea o cambia.
export const CONFIGURAN_UBICACIONES = ['dueno', 'gerente', 'permiso:config.editar'];
export const EDITAN_PRECIOS = ['dueno', 'gerente', 'permiso:precios.editar', 'permiso:clientes.editar'];
export const EDITAN_CLIENTES = ['gerente', 'vendedor', 'permiso:clientes.editar'];
// reportes.ver: el reporte para el contador (25_reporte_contador.sql).
export const VEN_REPORTES = ['gerente', 'contador', 'permiso:reportes.ver'];

// Desde este ancho el buscador de Vender muestra « · F2» (tailwind `sm`).
export const ANCHO_MIN_PLACEHOLDER_CON_TECLA = 640;

// Ticket del pedido (ronda 19): se dibuja al doble para que se lea nítido en el celular del proveedor.
export const ESCALA_TICKET = 2;

// Recorrido guiado: cada cuánto se revisa dónde está lo señalado y cuánto aire lleva el marco.
export const MS_SEGUIR_ELEMENTO = 120;
export const MARGEN_SENAL = 4;
export const RADIO_SENAL = 14;
