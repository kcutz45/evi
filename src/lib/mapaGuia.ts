/**
 * mapaGuia.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Todo lo que tiene la aplicación: qué es cada módulo, qué hay
 *            en cada pantalla y cómo se hace cada cosa; y su buscador.
 *
 * POR QUÉ EXISTE: El dueño pidió que un cliente nuevo vea en una sola
 *            pantalla qué existe y dónde buscarlo (27-dic-2026). Las
 *            pantallas salen del menú: una nueva aparece sola.
 *
 * DEPENDE DE: lib/ayudaTemas.ts, lib/routes.ts, gruposNavErp.ts (forma)
 * USADO EN:   components/erp/guia/MapaGuia.tsx
 * ---------------------------------------------------------------
 */
import type { EntradaNav, SubEntradaNav } from '@/components/erp/gruposNavErp';
import { TEMAS_AYUDA, type TemaAyuda } from './ayudaTemas';
import { sinTildes } from './catalogo';
import {
  RUTA_BANCOS, RUTA_CAJA, RUTA_CATEGORIAS, RUTA_COMBOS, RUTA_COMPRA_DIRECTA, RUTA_COMPRAS, RUTA_CUENTAS_DINERO, RUTA_EN_CAMINO, RUTA_ETIQUETAS, RUTA_FACTURAS, RUTA_FORMATO_DATOS, RUTA_GASTOS, RUTA_SUELDOS, RUTA_CONFIGURACION,
  RUTA_INVENTARIO, RUTA_INVENTARIO_INICIAL, RUTA_LISTAS_PRECIOS, RUTA_LOTES_PENDIENTES, RUTA_MOVIMIENTOS, RUTA_PAGOS_HECHOS, RUTA_PEDIDOS, RUTA_POR_PAGAR, RUTA_PRODUCTOS, RUTA_PROVEEDORES,
  RUTA_UBICACIONES,
} from './routes';

const QUE_MODULO: Record<string, string> = {
  panel: 'El resumen del día.',
  vender: 'El punto de venta: escanear, cobrar e imprimir el ticket.',
  ventas: 'Registro de ventas.',
  clientes: 'Sus datos, su tipo de precio, su crédito y sus abonos.',
  compras: 'Compras y entregas pendientes.',
  proveedores: 'Proveedores y saldos pendientes.',
  productos: 'Catálogo y precios.',
  inventario: 'Existencias por ubicación.',
  caja: 'El efectivo y los turnos.',
  bancos: 'Sus cuentas de banco y su saldo.',
  gastos: 'En qué se gasta y qué toca pagar.',
  sueldos: 'Los días y los pagos de sus empleados.',
  reportes: 'Resultados de ventas y contabilidad.',
  miembros: 'Personas con acceso y su rol.',
  gerentes: 'Los gerentes de todas sus empresas.',
  configuracion: 'Los ajustes del negocio elegido.',
};

const QUE_PANTALLA: Record<string, string> = {
  [RUTA_COMPRA_DIRECTA]: 'Mercadería que ya tiene en el negocio.',
  [RUTA_PEDIDOS]: 'Mercadería solicitada para otra fecha.',
  [RUTA_EN_CAMINO]: 'Pedidos por llegar; aquí se reciben.',
  [RUTA_COMPRAS]: 'Compras del período y tareas pendientes.',
  [RUTA_PROVEEDORES]: 'Sus datos y su historial.',
  [RUTA_FACTURAS]: 'Todas las compras con su comprobante.',
  [RUTA_POR_PAGAR]: 'Créditos activos, vencidos y por vencer.',
  [RUTA_PAGOS_HECHOS]: 'Pagos realizados y cuenta de origen.',
  [RUTA_PRODUCTOS]: 'Crear, buscar y editar.',
  [RUTA_COMBOS]: 'Promociones y regalos.',
  [RUTA_LISTAS_PRECIOS]: 'Precios por tipo de cliente.',
  [RUTA_CATEGORIAS]: 'Grupos para ordenar el catálogo.',
  [RUTA_ETIQUETAS]: 'Códigos de barras para imprimir.',
  [RUTA_FORMATO_DATOS]: 'Cómo se escriben nombres y códigos.',
  [RUTA_INVENTARIO]: 'Existencia de cada producto.',
  [RUTA_MOVIMIENTOS]: 'Entradas, salidas, ajustes y traslados.',
  [RUTA_INVENTARIO_INICIAL]: 'Existencia al iniciar.',
  [RUTA_UBICACIONES]: 'Bodegas y puntos de venta.',
  [RUTA_LOTES_PENDIENTES]: 'Mercadería sin lote o vencimiento.',
  [RUTA_CAJA]: 'Abrir, registrar movimientos y cerrar.',
  [RUTA_CUENTAS_DINERO]: 'Cajón y otros fondos en efectivo.',
  [RUTA_BANCOS]: 'Saldos y movimientos de cada cuenta.',
  [RUTA_CONFIGURACION]: 'Negocio, equipo, gastos y sueldos: el engranaje junto al nombre de la empresa.',
  [RUTA_GASTOS]: 'Registro del mes y gastos fijos.',
  [RUTA_SUELDOS]: 'Marcar días, pagar y dar adelantos.',
};

// El orden de quien comienza: primero el producto, después existencias, caja y venta.
const ORDEN = ['productos', 'inventario', 'compras', 'proveedores', 'caja', 'bancos', 'gastos', 'sueldos', 'vender', 'clientes', 'ventas', 'reportes', 'miembros', 'gerentes', 'configuracion', 'panel'];

export interface PantallaMapa extends SubEntradaNav { que: string }
export interface ModuloMapa { id: string; label: string; Icon: EntradaNav['Icon']; que: string; pantallas: PantallaMapa[]; temas: TemaAyuda[] }

export function armarMapa(modulos: EntradaNav[], puede: (href: string) => boolean): ModuloMapa[] {
  return modulos
    .filter((m) => ORDEN.includes(m.id))
    .sort((a, b) => ORDEN.indexOf(a.id) - ORDEN.indexOf(b.id))
    .map((m) => ({
      id: m.id, label: m.label, Icon: m.Icon, que: QUE_MODULO[m.id] ?? '',
      pantallas: (m.hijos ?? (m.href ? [{ href: m.href, label: `Abrir ${m.label}` }] : [])).map((h) => ({ ...h, que: QUE_PANTALLA[h.href] ?? '' })),
      temas: TEMAS_AYUDA.filter((t) => t.modulo === m.id && puede(t.href)),
    }));
}

// Cada palabra debe estar en lo que se muestra: «abrir caja» encuentra el tema aunque haya otras en medio.
export function buscarEnMapa(mapa: ModuloMapa[], texto: string): ModuloMapa[] {
  const palabras = sinTildes(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return mapa;
  const coincide = (...partes: string[]) => { const t = sinTildes(partes.join(' ')); return palabras.every((p) => t.includes(p)); };
  return mapa.flatMap((m) => {
    if (coincide(m.label)) return [m];
    const pantallas = m.pantallas.filter((p) => coincide(p.label, p.que));
    const temas = m.temas.filter((t) => coincide(t.titulo, t.que, ...t.pasos));
    return pantallas.length + temas.length > 0 ? [{ ...m, pantallas, temas }] : [];
  });
}
