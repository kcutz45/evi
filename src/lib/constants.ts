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

// Escalas por cantidad por presentación y lista (16_rpc_precios.sql acepta 10).
export const MAX_ESCALAS = 5;

// Roles que pueden crear y ordenar productos y categorías (catalogo.editar
// en 13_arranque.sql). El Dueño puede todo aunque no tenga rol.
export const EDITAN_CATALOGO = ['gerente', 'bodeguero', 'regente'];
// Roles con permiso inventario.inicial (13_arranque.sql); el Dueño siempre.
export const CARGAN_INVENTARIO = ['gerente'];
// inventario.ajustar (ajustes y mermas) e inventario.trasladar.
export const AJUSTAN_INVENTARIO = ['gerente', 'regente'];
export const TRASLADAN_INVENTARIO = ['gerente', 'bodeguero'];
// compra.recibir y proveedores.editar (13_arranque.sql); el Dueño siempre puede.
export const RECIBEN_COMPRAS = ['gerente', 'bodeguero'];
export const EDITAN_PROVEEDORES = ['gerente'];
// compra.facturar: registrar facturas de proveedor.
export const FACTURAN_COMPRAS = ['gerente'];
// compra.anular (27_anular_compra.sql): anular una compra mal registrada.
export const ANULAN_COMPRAS = ['gerente'];
// compra.pedir (30_pedidos.sql): hacer y cerrar pedidos a proveedores.
export const PIDEN_COMPRAS = ['gerente', 'bodeguero'];
// Cuántos pedidos (los más nuevos) se cargan en la pantalla de Pedidos.
export const PEDIDOS_RECIENTES = 60;
// Crean y archivan cuentas de dinero (permiso config.editar), además del Dueño.
export const EDITAN_CUENTAS = ['gerente'];
// Cuántos movimientos de dinero se ven en la pantalla de cuentas.
export const MOVIMIENTOS_RECIENTES = 30;
// Tope para un movimiento escrito a mano: más que esto casi siempre es un cero de más.
export const MONTO_MAXIMO_MOVIMIENTO = 10_000_000;
// IVA de Guatemala: las facturas traen el total con IVA incluido.
export const TASA_IVA = 0.12;
// Días de crédito que acepta suppliers.credit_days.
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
