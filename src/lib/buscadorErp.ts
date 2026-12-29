/**
 * buscadorErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lógica pura del buscador global del ERP: las acciones de
 *            «crear», y buscar sin tildes ni mayúsculas en pantallas,
 *            acciones, productos, clientes y proveedores.
 *
 * POR QUÉ EXISTE: Como el buscador de Alegra (docs/ALEGRA_ESTUDIO.md
 *            §3.3): encuentra datos Y acciones. Separado de la vista para
 *            que el botón «+» use las mismas acciones de crear.
 *
 * DEPENDE DE: lib/routes.ts, lib/constants.ts
 * USADO EN:   hooks/useBuscadorErp.ts, components/erp/MenuCrearErp.tsx
 * ---------------------------------------------------------------
 */
import { RESULTADOS_CON_FILTRO_BUSCADOR, RESULTADOS_POR_TIPO_BUSCADOR } from './constants';
import {
  RUTA_CLIENTES,
  RUTA_MOVIMIENTO,
  RUTA_NUEVA_FACTURA,
  RUTA_PEDIDO_NUEVO,
  RUTA_PRODUCTO_NUEVO,
  RUTA_PROVEEDORES,
  RUTA_RECIBIR,
  RUTA_VENDER,
} from './routes';

export type TipoResultado = 'accion' | 'pantalla' | 'producto' | 'cliente' | 'proveedor';
export type FiltroBuscador = 'todos' | 'ir' | 'producto' | 'cliente' | 'proveedor';

export interface ResultadoBusqueda {
  id: string;
  tipo: TipoResultado;
  titulo: string;
  detalle: string;
  href: string;
  // Más palabras con las que se encuentra («factura» → Recibir mercadería).
  claves?: string;
}

export const FILTROS_BUSCADOR: { id: FiltroBuscador; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'ir', label: 'Pantallas y acciones' },
  { id: 'producto', label: 'Productos' },
  { id: 'cliente', label: 'Clientes' },
  { id: 'proveedor', label: 'Proveedores' },
];

export const NOMBRE_TIPO: Record<TipoResultado, string> = {
  accion: 'Crear', pantalla: 'Ir a', producto: 'Productos', cliente: 'Clientes', proveedor: 'Proveedores',
};

const crear = (id: string, titulo: string, detalle: string, href: string, claves = ''): ResultadoBusqueda =>
  ({ id: `crear-${id}`, tipo: 'accion', titulo, detalle, href, claves: `crear nuevo nueva ${claves}` });

// Lo que se crea seguido, en el orden del día: vender, comprar, catálogo, contactos.
export const ACCIONES_CREAR: ResultadoBusqueda[] = [
  crear('venta', 'Nueva venta', 'Abre el punto de venta', RUTA_VENDER, 'vender cobrar caja'),
  crear('recepcion', 'Recibir mercadería', 'Entrada de producto de un proveedor', RUTA_RECIBIR, 'compra factura ingreso'),
  crear('factura', 'Factura de compra', 'Registrar una compra a crédito', RUTA_NUEVA_FACTURA, 'compra gasto'),
  crear('pedido', 'Pedido a proveedor', 'Mercadería por encargar', RUTA_PEDIDO_NUEVO, 'orden compra'),
  crear('producto', 'Producto', 'Agregar al catálogo', RUTA_PRODUCTO_NUEVO, 'item articulo'),
  crear('movimiento', 'Ajuste de inventario', 'Merma, traslado o conteo', RUTA_MOVIMIENTO, 'merma traslado conteo'),
  crear('cliente', 'Cliente', 'Con o sin NIT, para darle crédito', `${RUTA_CLIENTES}?nuevo=1`, 'credito fiado contacto'),
  crear('proveedor', 'Proveedor', 'Datos y condiciones de compra', `${RUTA_PROVEEDORES}?nuevo=1`, 'contacto'),
];

export const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Todas las palabras escritas tienen que aparecer (en cualquier orden).
function coincide(r: ResultadoBusqueda, palabras: string[]): boolean {
  const donde = normalizar(`${r.titulo} ${r.detalle} ${r.claves ?? ''}`);
  return palabras.every((p) => donde.includes(p));
}

const entraEnFiltro = (tipo: TipoResultado, filtro: FiltroBuscador) =>
  filtro === 'todos' || tipo === filtro || (filtro === 'ir' && (tipo === 'accion' || tipo === 'pantalla'));

// Devuelve los resultados en el orden de `todos`, con un tope por tipo.
export function buscarEnErp(todos: ResultadoBusqueda[], texto: string, filtro: FiltroBuscador): ResultadoBusqueda[] {
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
  const tope = filtro === 'todos' ? RESULTADOS_POR_TIPO_BUSCADOR : RESULTADOS_CON_FILTRO_BUSCADOR;
  const cuenta: Partial<Record<TipoResultado, number>> = {};
  return todos.filter((r) => {
    if (!entraEnFiltro(r.tipo, filtro) || !coincide(r, palabras)) return false;
    const n = (cuenta[r.tipo] ?? 0) + 1;
    cuenta[r.tipo] = n;
    return n <= tope;
  });
}
