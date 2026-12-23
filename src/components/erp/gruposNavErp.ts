/**
 * gruposNavErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El menú del ERP agrupado en secciones con submenús
 *            (Ventas ▾, Compras ▾, Proveedores ▾, Inventario ▾, Caja y bancos ▾),
 *            y cuál entrada está activa según la ruta.
 *
 * POR QUÉ EXISTE: Con 10 módulos planos, pantallas como «Por pagar» o
 *            «Proveedores» quedaban escondidas dentro de su módulo. Se
 *            ordena como Alegra (docs/ALEGRA_ESTUDIO.md §13.1): lo diario
 *            arriba, agrupado por lo que entra y lo que sale.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/BarraErp.tsx, HojaMasErp.tsx
 * ---------------------------------------------------------------
 */
import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  LayoutGrid,
  ScanBarcode,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  RUTA_CAJA,
  RUTA_CATEGORIAS,
  RUTA_CLIENTES,
  RUTA_COMBOS,
  RUTA_COMPRA_DIRECTA,
  RUTA_COMPRAS,
  RUTA_CUENTAS_DINERO,
  RUTA_EN_CAMINO,
  RUTA_ETIQUETAS,
  RUTA_FACTURAS,
  RUTA_INICIO,
  RUTA_INVENTARIO,
  RUTA_INVENTARIO_INICIAL,
  RUTA_LISTAS_PRECIOS,
  RUTA_LOTES_PENDIENTES,
  RUTA_MIEMBROS,
  RUTA_MOVIMIENTOS,
  RUTA_PEDIDOS,
  RUTA_PENDIENTES,
  RUTA_POR_PAGAR,
  RUTA_PRODUCTOS,
  RUTA_PROVEEDORES,
  RUTA_QUE_COMPRAR,
  RUTA_RECIBIR,
  RUTA_REPORTES_ERP,
  RUTA_VENDER,
} from '@/lib/routes';

export interface SubEntradaNav {
  href: string;
  label: string;
}

export interface EntradaNav {
  id: string;
  label: string;
  Icon: LucideIcon;
  // Sin hijos es un enlace directo; con hijos, un grupo que se despliega.
  href?: string;
  hijos?: SubEntradaNav[];
  // «Vender» se pinta distinto: abre el punto de venta, no es un módulo más.
  destacado?: boolean;
}

export const GRUPOS_NAV: EntradaNav[] = [
  { id: 'panel', label: 'Panel', Icon: LayoutGrid, href: RUTA_INICIO },
  { id: 'pendientes', label: 'Pendientes', Icon: ClipboardCheck, href: RUTA_PENDIENTES },
  { id: 'vender', label: 'Vender', Icon: ScanBarcode, href: RUTA_VENDER, destacado: true },
  {
    // Ventas: lo del cliente (su fiado vive en su ficha) y cómo se le cobra (combos y precios).
    id: 'ventas', label: 'Ventas', Icon: Users, hijos: [
      { href: RUTA_CLIENTES, label: 'Clientes y fiado' },
      { href: RUTA_COMBOS, label: 'Combos' },
      { href: RUTA_LISTAS_PRECIOS, label: 'Listas de precios' },
    ],
  },
  {
    // Comprar: hacer la compra o el pedido, verlo en ruta y recibirlo.
    id: 'compras', label: 'Compras', Icon: ShoppingCart, hijos: [
      { href: RUTA_COMPRAS, label: 'Resumen de compras' },
      { href: RUTA_COMPRA_DIRECTA, label: 'Nueva compra' },
      { href: RUTA_PEDIDOS, label: 'Pedidos a proveedores' },
      { href: RUTA_EN_CAMINO, label: 'En ruta' },
      { href: RUTA_RECIBIR, label: 'Recibir mercadería' },
      { href: RUTA_QUE_COMPRAR, label: 'Recomendación de compras' },
    ],
  },
  {
    // Lo del proveedor (pedido del dueño, 23-dic-2026): su registro, sus compras y lo que se le debe.
    id: 'proveedores', label: 'Proveedores', Icon: Truck, hijos: [
      { href: RUTA_PROVEEDORES, label: 'Lista de proveedores' },
      { href: RUTA_FACTURAS, label: 'Compras registradas' },
      { href: RUTA_POR_PAGAR, label: 'Por pagar' },
    ],
  },
  {
    id: 'inventario', label: 'Inventario', Icon: Boxes, hijos: [
      { href: RUTA_PRODUCTOS, label: 'Productos' },
      { href: RUTA_INVENTARIO, label: 'Existencias' },
      { href: RUTA_MOVIMIENTOS, label: 'Movimientos y ajustes' },
      { href: RUTA_INVENTARIO_INICIAL, label: 'Inventario inicial' },
      { href: RUTA_LOTES_PENDIENTES, label: 'Lotes pendientes' },
      { href: RUTA_CATEGORIAS, label: 'Categorías' },
      { href: RUTA_ETIQUETAS, label: 'Etiquetas' },
    ],
  },
  {
    id: 'caja', label: 'Caja y bancos', Icon: Wallet, hijos: [
      { href: RUTA_CAJA, label: 'Turnos de caja' },
      { href: RUTA_CUENTAS_DINERO, label: 'Cuentas de dinero' },
    ],
  },
  { id: 'reportes', label: 'Reportes', Icon: BarChart3, href: RUTA_REPORTES_ERP },
  { id: 'miembros', label: 'Miembros', Icon: UserCog, href: RUTA_MIEMBROS },
];

// Deja solo lo que el rol puede abrir; un grupo sin hijos visibles desaparece.
export function gruposVisibles(puede: (href: string) => boolean): EntradaNav[] {
  return GRUPOS_NAV.flatMap((e) => {
    if (!e.hijos) return e.href && !puede(e.href) ? [] : [e];
    const hijos = e.hijos.filter((h) => puede(h.href));
    return hijos.length ? [{ ...e, hijos }] : [];
  });
}

function todasLasRutas(): string[] {
  return GRUPOS_NAV.flatMap((e) => (e.hijos ? e.hijos.map((h) => h.href) : e.href ? [e.href] : []));
}

const coincide = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

// La ruta más larga que coincide gana: /compras/por-pagar/123 marca «Por pagar», no «Resumen de compras».
export function hrefActivo(pathname: string): string | undefined {
  return todasLasRutas()
    .filter((href) => coincide(pathname, href))
    .sort((a, b) => b.length - a.length)[0];
}

export function grupoDeRuta(pathname: string): string | undefined {
  const activo = hrefActivo(pathname);
  return GRUPOS_NAV.find((e) => e.hijos?.some((h) => h.href === activo))?.id;
}
