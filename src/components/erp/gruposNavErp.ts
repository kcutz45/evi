/**
 * gruposNavErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El menú del ERP agrupado en secciones con submenús
 *            (Compras ▾, Proveedores ▾, Productos ▾, Inventario ▾, Caja y bancos ▾),
 *            y cuál entrada está activa según la ruta.
 *
 * POR QUÉ EXISTE: Con 10 módulos planos, pantallas como «Por pagar» o
 *            «Proveedores» quedaban escondidas dentro de su módulo. Se
 *            ordena como Alegra (docs/ALEGRA_ESTUDIO.md §13.1): lo diario
 *            arriba, agrupado por lo que entra y lo que sale.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/BarraErp.tsx, HojaMasErp.tsx, BuscadorErp.tsx, configuracion/BotonConfiguracion.tsx
 * ---------------------------------------------------------------
 */
import {
  BarChart3,
  BookOpen,
  Boxes,
  Landmark,
  LayoutGrid,
  ScanBarcode,
  ShieldCheck,
  ShoppingCart,
  HandCoins,
  Settings,
  Package,
  Receipt,
  TrendingUp,
  Truck,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  RUTA_BANCOS,
  RUTA_CAJA,
  RUTA_CATEGORIAS,
  RUTA_CLIENTES,
  RUTA_COMBOS,
  RUTA_COMPRA_DIRECTA,
  RUTA_COMPRAS,
  RUTA_CUENTAS_DINERO,
  RUTA_EN_CAMINO,
  RUTA_ETIQUETAS,
  RUTA_FORMATO_DATOS,
  RUTA_FACTURAS,
  RUTA_GASTOS,
  RUTA_GERENTES,
  RUTA_GUIA,
  RUTA_INICIO,
  RUTA_INVENTARIO,
  RUTA_INVENTARIO_INICIAL,
  RUTA_LISTAS_PRECIOS,
  RUTA_LOTES_PENDIENTES,
  RUTA_MIEMBROS,
  RUTA_MOVIMIENTOS,
  RUTA_PAGOS_HECHOS,
  RUTA_PEDIDOS,
  RUTA_POR_PAGAR,
  RUTA_PRODUCTOS,
  RUTA_PROVEEDORES,
  RUTA_REPORTES_ERP,
  RUTA_SUELDOS,
  RUTA_CONFIGURACION,
  RUTA_UBICACIONES,
  RUTA_VENDER,
  RUTA_VENTAS,
} from '@/lib/routes';

export interface SubEntradaNav {
  href: string;
  label: string;
}

export interface EntradaNav {
  id: string;
  label: string;
  descripcion: string;
  Icon: LucideIcon;
  // Sin hijos es un enlace directo; con hijos, un grupo que se despliega.
  href?: string;
  hijos?: SubEntradaNav[];
  // «Vender» se pinta distinto: abre el punto de venta, no es un módulo más.
  destacado?: boolean;
  // Lo administrativo no llena la barra: se abre desde el engranaje (dueño, 31-dic-2026).
  enEngranaje?: boolean;
}

// También son las pestañas de estas pantallas en el celular (productos/PestanasProductos.tsx).
export const PANTALLAS_PRODUCTOS: SubEntradaNav[] = [
  { href: RUTA_PRODUCTOS, label: 'Lista de productos' },
  { href: RUTA_COMBOS, label: 'Combos' },
  { href: RUTA_LISTAS_PRECIOS, label: 'Listas de precios' },
  { href: RUTA_CATEGORIAS, label: 'Categorías' },
  { href: RUTA_ETIQUETAS, label: 'Etiquetas' },
  { href: RUTA_FORMATO_DATOS, label: 'Formato de datos' },
];

// Lo del dinero con el proveedor; también son sus pestañas en el celular (compras/PestanasProveedores.tsx).
export const PANTALLAS_PROVEEDORES: SubEntradaNav[] = [
  { href: RUTA_PROVEEDORES, label: 'Proveedores' },
  { href: RUTA_POR_PAGAR, label: 'Créditos activos' },
  { href: RUTA_PAGOS_HECHOS, label: 'Pagos realizados' },
];

export const GRUPOS_NAV: EntradaNav[] = [
  { id: 'panel', label: 'Dashboard', descripcion: 'Resumen del día y pendientes', Icon: LayoutGrid, href: RUTA_INICIO },
  { id: 'vender', label: 'Vender', descripcion: 'Punto de venta y cobro', Icon: ScanBarcode, href: RUTA_VENDER, destacado: true },
  { id: 'ventas', label: 'Ventas', descripcion: 'Registro diario y reportes', Icon: TrendingUp, href: RUTA_VENTAS },
  { id: 'clientes', label: 'Clientes', descripcion: 'Saldos por cobrar y abonos', Icon: Users, href: RUTA_CLIENTES },
  {
    // Compras es la mercadería y Proveedores el dinero (dueño, 28-dic-2026; docs/PROPUESTA_COMPRAS.md).
    id: 'compras', label: 'Compras', descripcion: 'Comprar, recibir e historial', Icon: ShoppingCart, hijos: [
      { href: RUTA_COMPRA_DIRECTA, label: 'Comprar' },
      { href: RUTA_EN_CAMINO, label: 'Por recibir' },
      { href: RUTA_PEDIDOS, label: 'Pedidos' },
      { href: RUTA_FACTURAS, label: 'Historial' },
    ],
  },
  {
    id: 'proveedores', label: 'Proveedores', descripcion: 'A quién le debe y sus pagos', Icon: Truck, hijos: PANTALLAS_PROVEEDORES,
  },
  {
    // Todo lo del producto junto, con sus precios y combos (dueño, 26-dic-2026).
    id: 'productos', label: 'Productos', descripcion: 'Catálogo, precios y combos', Icon: Package, hijos: PANTALLAS_PRODUCTOS,
  },
  {
    id: 'inventario', label: 'Inventario', descripcion: 'Existencias, bodegas y movimientos', Icon: Boxes, hijos: [
      { href: RUTA_INVENTARIO, label: 'Existencias' },
      { href: RUTA_MOVIMIENTOS, label: 'Movimientos y ajustes' },
      { href: RUTA_INVENTARIO_INICIAL, label: 'Inventario inicial' },
      { href: RUTA_UBICACIONES, label: 'Bodegas y tiendas' },
      { href: RUTA_LOTES_PENDIENTES, label: 'Lotes pendientes' },
    ],
  },
  {
    // Caja y Bancos, totalmente separados (dueño, 28-dic-2026).
    id: 'caja', label: 'Caja', descripcion: 'Turnos de caja y efectivo', Icon: Wallet, hijos: [
      { href: RUTA_CAJA, label: 'Turnos de caja' },
      { href: RUTA_CUENTAS_DINERO, label: 'Efectivo' },
    ],
  },
  { id: 'bancos', label: 'Bancos', descripcion: 'Cuentas bancarias y saldos', Icon: Landmark, href: RUTA_BANCOS },
  { id: 'gastos', label: 'Gastos', descripcion: 'Fijos, variables y otros', Icon: Receipt, href: RUTA_GASTOS, enEngranaje: true },
  { id: 'sueldos', label: 'Sueldos', descripcion: 'Empleados, días y pagos', Icon: HandCoins, href: RUTA_SUELDOS, enEngranaje: true },
  { id: 'reportes', label: 'Reportes', descripcion: 'Márgenes, horarios y análisis', Icon: BarChart3, href: RUTA_REPORTES_ERP },
  { id: 'miembros', label: 'Miembros', descripcion: 'Equipo y permisos', Icon: UserCog, href: RUTA_MIEMBROS, enEngranaje: true },
  { id: 'gerentes', label: 'Gerentes', descripcion: 'Autorizaciones pendientes', Icon: ShieldCheck, href: RUTA_GERENTES, enEngranaje: true },
  { id: 'configuracion', label: 'Configuración', descripcion: 'Negocio, equipo y gastos', Icon: Settings, href: RUTA_CONFIGURACION, enEngranaje: true },
  { id: 'guia', label: 'Guía y ayuda', descripcion: 'Pasos iniciales y práctica', Icon: BookOpen, href: RUTA_GUIA },
];

// Deja solo lo que el rol puede abrir; un grupo sin hijos visibles desaparece.
// Trae todo, también lo del engranaje: lo usan el buscador y la guía.
export function gruposVisibles(puede: (href: string) => boolean): EntradaNav[] {
  return GRUPOS_NAV.flatMap((e) => {
    if (!e.hijos) return e.href && !puede(e.href) ? [] : [e];
    const hijos = e.hijos.filter((h) => puede(h.href));
    return hijos.length ? [{ ...e, hijos }] : [];
  });
}

// Lo que se pinta en la barra lateral y en «Más».
export const gruposDelMenu = (puede: (href: string) => boolean): EntradaNav[] => gruposVisibles(puede).filter((e) => !e.enEngranaje);

function todasLasRutas(): string[] {
  return GRUPOS_NAV.flatMap((e) => (e.hijos ? e.hijos.map((h) => h.href) : e.href ? [e.href] : []));
}

const coincide = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

// La ruta más larga que coincide gana: /compras/facturas/nueva marca «Historial».
export function hrefActivo(pathname: string): string | undefined {
  return todasLasRutas()
    .filter((href) => coincide(pathname, href))
    .sort((a, b) => b.length - a.length)[0];
}

// Configuración y lo que se abre desde ella: el engranaje queda marcado.
export const esDelEngranaje = (href: string | undefined): boolean => GRUPOS_NAV.some((e) => e.enEngranaje && e.href === href);

export function grupoDeRuta(pathname: string): string | undefined {
  const activo = hrefActivo(pathname);
  const grupo = GRUPOS_NAV.find((e) => e.hijos?.some((h) => h.href === activo))?.id;
  // El resumen y la recepción no están en el menú, pero son de Compras.
  return grupo ?? (coincide(pathname, RUTA_COMPRAS) ? 'compras' : undefined);
}
