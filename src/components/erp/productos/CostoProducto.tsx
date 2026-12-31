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
'use client';

import { BadgeDollarSign, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import { esUnidadBase, filasPresentaciones, totalFicha, type FilaPresentacion } from '@/lib/fichaCosto';
import { nombreBase } from '@/lib/inventario';
import type { PresentacionAGuardar } from '@/lib/presentaciones';
import type { Escala, FichaProducto, ListaPrecios } from '@/types/precios';
import { SeccionErp } from '../SeccionErp';
import { CostoEstimado } from './ficha/CostoEstimado';
import { EliminarPresentacion } from './ficha/EliminarPresentacion';
import { HojaPresentacion } from './ficha/HojaPresentacion';
import { TablaPrecios } from './ficha/TablaPrecios';

export interface AccionesPresentacion {
  guardar: (clave: string, p: PresentacionAGuardar) => Promise<void>;
  eliminar: (presentacionId: string) => Promise<void>;
}

interface CostoProductoProps {
  ficha: FichaProducto;
  listas: ListaPrecios[];
  // null = no puede escribir el costo estimado (no maneja precios).
  onCostoEstimado: ((costo: number) => Promise<void>) | null;
  // null = no maneja precios.
  onGuardar: ((clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>) | null;
  // null = solo consulta o no maneja el catálogo.
  presentaciones: AccionesPresentacion | null;
}

export function CostoProducto({ ficha, listas, onCostoEstimado, onGuardar, presentaciones }: CostoProductoProps) {
  const filas = filasPresentaciones(ficha);
  const [enHoja, setEnHoja] = useState<FilaPresentacion | 'nueva' | null>(null);
  const editada = enHoja === 'nueva' ? null : enHoja;
  const [porEliminar, setPorEliminar] = useState<FilaPresentacion | null>(null);
  // Sin ver existencias no se sabe si está en cero: no se ofrece el costo estimado.
  const conExistencias = useVeExistencias();
  const base = nombreBase(ficha.producto).toLowerCase();
  return (
    <SeccionErp Icon={BadgeDollarSign} tono="mint" titulo="Precios y ganancia"
      ayuda="Ganancia según precio principal y costo promedio.">
      <TablaPrecios filas={filas} listas={listas} precios={ficha.precios} base={base} onGuardar={onGuardar}
        acciones={presentaciones && { onEditar: setEnHoja, onEliminar: setPorEliminar }} />
      {presentaciones && <Button variant="soft" className="self-start" icon={<Plus size={16} aria-hidden />} onClick={() => setEnHoja('nueva')}>Agregar presentación</Button>}
      {onCostoEstimado && conExistencias && totalFicha(ficha) === 0 && <CostoEstimado base={base} actual={ficha.costo.promedio} onGuardar={onCostoEstimado} />}
      {presentaciones && enHoja && (
        <HojaPresentacion f={editada} base={base} esBase={editada !== null && esUnidadBase(filas, editada)} puedePrecios={onGuardar !== null}
          onGuardar={presentaciones.guardar} onCerrar={() => setEnHoja(null)} />
      )}
      {presentaciones && porEliminar && <EliminarPresentacion f={porEliminar} base={base} onEliminar={presentaciones.eliminar} onCerrar={() => setPorEliminar(null)} />}
    </SeccionErp>
  );
}
