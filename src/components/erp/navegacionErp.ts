/**
 * navegacionErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los módulos del ERP, en el orden en que se usan durante
 *            el día, con su ruta, ícono y fase de construcción.
 *
 * POR QUÉ EXISTE: Una sola lista alimenta la barra lateral (PC), la
 *            barra de abajo (celular) y las tarjetas del panel. `fase`
 *            dice en qué etapa de docs/ERP_APP.md se construye.
 *
 * USADO EN:   components/erp/BarraErp.tsx, NavInferiorErp.tsx, PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  LayoutGrid,
  Package,
  ScanBarcode,
  Truck,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  RUTA_CAJA,
  RUTA_CLIENTES,
  RUTA_COMPRAS,
  RUTA_INICIO,
  RUTA_INVENTARIO,
  RUTA_MIEMBROS,
  RUTA_PENDIENTES,
  RUTA_PRODUCTOS,
  RUTA_REPORTES_ERP,
  RUTA_VENDER,
} from '@/lib/routes';

export interface ModuloErp {
  href: string;
  label: string;
  descripcion: string;
  Icon: LucideIcon;
  fase: number;
  // En el celular solo caben 4 en la barra de abajo; el resto va en el panel.
  enBarraInferior?: boolean;
}

export const PANEL: ModuloErp = {
  href: RUTA_INICIO, label: 'Panel', descripcion: 'Resumen de la empresa', Icon: LayoutGrid, fase: 1, enBarraInferior: true,
};

export const MODULOS: ModuloErp[] = [
  { href: RUTA_VENDER, label: 'Vender', descripcion: 'Punto de venta con lector de código de barras', Icon: ScanBarcode, fase: 4, enBarraInferior: true },
  { href: RUTA_CAJA, label: 'Caja', descripcion: 'Abrir, cerrar y cuadrar la caja', Icon: Wallet, fase: 4, enBarraInferior: true },
  { href: RUTA_PRODUCTOS, label: 'Productos', descripcion: 'Catálogo, presentaciones, códigos y precios', Icon: Package, fase: 2, enBarraInferior: true },
  { href: RUTA_INVENTARIO, label: 'Inventario', descripcion: 'Existencias, Kardex, ajustes, mermas y traslados', Icon: Boxes, fase: 3 },
  { href: RUTA_COMPRAS, label: 'Compras', descripcion: 'Proveedores, recepciones y facturas', Icon: Truck, fase: 3 },
  { href: RUTA_CLIENTES, label: 'Clientes', descripcion: 'Clientes, crédito y cobros', Icon: Users, fase: 5 },
  { href: RUTA_PENDIENTES, label: 'Pendientes', descripcion: 'Autorizaciones, límites y cierre de mes', Icon: ClipboardCheck, fase: 6 },
  { href: RUTA_MIEMBROS, label: 'Miembros', descripcion: 'Quién entra a la empresa y con qué rol', Icon: UserCog, fase: 6 },
  { href: RUTA_REPORTES_ERP, label: 'Reportes', descripcion: 'Ventas del día y del mes, y el reporte para el contador', Icon: BarChart3, fase: 7 },
];

export function moduloPorRuta(href: string): ModuloErp | undefined {
  return MODULOS.find((m) => m.href === href);
}
