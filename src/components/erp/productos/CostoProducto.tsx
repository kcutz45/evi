/**
 * CostoProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La sección «Precios y ganancia» de la ficha: la tabla con
 *            todas las listas juntas y, si no hay existencia, el costo
 *            estimado.
 *
 * POR QUÉ EXISTE: El dueño quiere ver en un lugar a cuánto vende cada
 *            presentación al público y al mayorista y cuánto le gana.
 *
 * DEPENDE DE: productos/ficha/TablaPrecios.tsx, productos/ficha/CostoEstimado.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import { BadgeDollarSign } from 'lucide-react';
import { filasPresentaciones, totalFicha } from '@/lib/fichaCosto';
import { nombreBase } from '@/lib/inventario';
import type { Escala, FichaProducto, ListaPrecios } from '@/types/precios';
import { SeccionErp } from '../SeccionErp';
import { CostoEstimado } from './ficha/CostoEstimado';
import { TablaPrecios } from './ficha/TablaPrecios';

interface CostoProductoProps {
  ficha: FichaProducto;
  listas: ListaPrecios[];
  // null = no puede escribir el costo estimado (no maneja precios).
  onCostoEstimado: ((costo: number) => Promise<void>) | null;
  // null = solo consulta; en modo edición cada precio se cambia en la tabla.
  onGuardar: ((clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>) | null;
}

export function CostoProducto({ ficha, listas, onCostoEstimado, onGuardar }: CostoProductoProps) {
  const base = nombreBase(ficha.producto).toLowerCase();
  return (
    <SeccionErp Icon={BadgeDollarSign} tono="mint" titulo="Precios y ganancia"
      ayuda="Cada lista con sus escalas. La ganancia usa el precio principal y el costo promedio.">
      <TablaPrecios filas={filasPresentaciones(ficha)} listas={listas} precios={ficha.precios} base={base} onGuardar={onGuardar} />
      {onCostoEstimado && totalFicha(ficha) === 0 && <CostoEstimado base={base} actual={ficha.costo.promedio} onGuardar={onCostoEstimado} />}
    </SeccionErp>
  );
}
