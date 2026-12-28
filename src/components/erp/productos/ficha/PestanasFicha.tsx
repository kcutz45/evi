/**
 * PestanasFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las secciones de la ficha del producto, con su nombre e ícono.
 *
 * POR QUÉ EXISTE: El dueño (27-dic-2026) no lograba ubicarse con pestañas de
 *            solo texto.
 *
 * DEPENDE DE: components/erp/ficha/NavFicha.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, BadgeDollarSign, Barcode, BarChart3, ClipboardList, ShoppingCart, type LucideIcon } from 'lucide-react';
import { NavFicha } from '../../ficha/NavFicha';

export type PestanaFicha = 'resumen' | 'precios' | 'estadisticas' | 'compras' | 'movimientos' | 'variantes';

export const SECCION: Record<PestanaFicha, { texto: string; corto: string; Icon: LucideIcon }> = {
  resumen: { texto: 'Resumen', corto: 'Resumen', Icon: ClipboardList },
  precios: { texto: 'Precios', corto: 'Precios', Icon: BadgeDollarSign },
  estadisticas: { texto: 'Estadísticas', corto: 'Ventas', Icon: BarChart3 },
  compras: { texto: 'Historial de compras', corto: 'Compras', Icon: ShoppingCart },
  movimientos: { texto: 'Movimientos', corto: 'Historial', Icon: ArrowLeftRight },
  variantes: { texto: 'Variantes y códigos', corto: 'Códigos', Icon: Barcode },
};

interface PestanasFichaProps { pestanas: PestanaFicha[]; activa: PestanaFicha; onElegir: (p: PestanaFicha) => void }

export function PestanasFicha({ pestanas, activa, onElegir }: PestanasFichaProps) {
  return <NavFicha lateral etiqueta="Secciones del producto" activa={activa} onElegir={onElegir} secciones={pestanas.map((valor) => ({ valor, ...SECCION[valor] }))} />;
}
