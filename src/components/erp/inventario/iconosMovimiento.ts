/**
 * iconosMovimiento.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El ícono de cada movimiento de inventario.
 *
 * POR QUÉ EXISTE: El mismo movimiento se ve igual en la ficha y en Inventario.
 *
 * USADO EN:   inventario/ListaInventario.tsx, kardex/KardexProducto.tsx
 * ---------------------------------------------------------------
 */
import { ArrowLeftRight, SlidersHorizontal, Trash2, type LucideIcon } from 'lucide-react';
import type { TipoMovimiento } from '@/types/inventario';

export const ICONO_MOVIMIENTO: Record<TipoMovimiento, LucideIcon> = { ajuste: SlidersHorizontal, merma: Trash2, traslado: ArrowLeftRight };
