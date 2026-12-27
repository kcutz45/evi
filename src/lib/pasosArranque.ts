/**
 * pasosArranque.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pasos de la guía de inicio, su avance y qué resuelve cada
 *            módulo del menú.
 *
 * POR QUÉ EXISTE: Separa textos, orden y rutas del diseño. El avance lo
 *            calcula la base (getting_started, 48_registro.sql).
 *
 * DEPENDE DE: lib/routes.ts, zod
 * USADO EN:   services/erp/guiaService.ts, components/erp/guia/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import {
  RUTA_CAJA,
  RUTA_COMPRA_DIRECTA,
  RUTA_INVENTARIO_INICIAL,
  RUTA_MIEMBROS,
  RUTA_PRODUCTO_NUEVO,
  RUTA_VENDER,
} from '@/lib/routes';

export interface PasoArranqueBase {
  id: string;
  titulo: string;
  texto: string;
  href: string;
  accion: string;
  // Otra forma de cumplir el mismo paso.
  otra?: { texto: string; href: string };
}

export interface PasoArranque extends PasoArranqueBase {
  hecho: boolean;
}

export const PASOS_ARRANQUE: readonly PasoArranqueBase[] = [
  { id: 'productos', titulo: 'Registre su primer producto', texto: 'Nombre, código y precio de venta.', href: RUTA_PRODUCTO_NUEVO, accion: 'Crear producto' },
  { id: 'inventario', titulo: 'Registre una compra', texto: 'La mercadería entra al inventario.', href: RUTA_COMPRA_DIRECTA, accion: 'Registrar compra',
    otra: { texto: 'Ya tengo mercadería', href: RUTA_INVENTARIO_INICIAL } },
  { id: 'caja', titulo: 'Abra la caja', texto: 'Indique el efectivo con el que inicia el turno.', href: RUTA_CAJA, accion: 'Abrir caja' },
  { id: 'venta', titulo: 'Realice su primera venta', texto: 'Escanee o busque un producto y cobre.', href: RUTA_VENDER, accion: 'Ir a vender' },
  { id: 'equipo', titulo: 'Agregue a su equipo', texto: 'Cada persona ingresa con su teléfono y un PIN.', href: RUTA_MIEMBROS, accion: 'Agregar equipo' },
];

const avanceSchema = z.record(z.boolean());
export type AvanceGuia = z.infer<typeof avanceSchema>;

export function leerAvance(dato: unknown): AvanceGuia | null {
  const r = avanceSchema.safeParse(dato);
  return r.success ? r.data : null;
}

export function pasosConAvance(avance: AvanceGuia): PasoArranque[] {
  return PASOS_ARRANQUE.map((p) => ({ ...p, hecho: avance[p.id] === true }));
}

// Qué resuelve cada módulo del menú, en una línea (claves de gruposNavErp.ts).
export const RESUMEN_MODULO: Record<string, string> = {
  vender: 'Punto de venta: cobro y ticket.',
  ventas: 'Precios especiales y combos.',
  clientes: 'Datos, crédito y abonos de cada cliente.',
  compras: 'Pedidos y mercadería por recibir.',
  proveedores: 'Datos, facturas y saldos por pagar.',
  inventario: 'Productos, existencias y ajustes.',
  caja: 'Turnos, efectivo y cuentas bancarias.',
  reportes: 'Resultados de ventas y contabilidad.',
  miembros: 'Personas con acceso y sus permisos.',
};
