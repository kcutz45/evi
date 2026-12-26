/**
 * PestanasFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestañas de la ficha del producto.
 *
 * POR QUÉ EXISTE: La ficha mostraba todo junto y no se entendía: ahora cada tema tiene su lugar.
 *
 * DEPENDE DE: components/erp/ficha/Pestanas.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Pestanas } from '../../ficha/Pestanas';

export type PestanaFicha = 'resumen' | 'precios' | 'estadisticas' | 'compras' | 'movimientos' | 'variantes';

const NOMBRE_PESTANA: Record<PestanaFicha, string> = {
  resumen: 'Resumen',
  precios: 'Precios',
  estadisticas: 'Estadísticas',
  compras: 'Historial de compras',
  movimientos: 'Movimientos',
  variantes: 'Variantes y códigos',
};

export function PestanasFicha({ pestanas, activa, onElegir }: { pestanas: PestanaFicha[]; activa: PestanaFicha; onElegir: (p: PestanaFicha) => void }) {
  return <Pestanas etiqueta="Secciones del producto" activa={activa} onElegir={onElegir}
    pestanas={pestanas.map((valor) => ({ valor, texto: NOMBRE_PESTANA[valor] }))} />;
}
