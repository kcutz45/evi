/**
 * EliminarPresentacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Confirmación para eliminar una presentación del producto.
 *
 * POR QUÉ EXISTE: Se pierden sus precios y códigos: conviene decirlo antes, y mostrar aquí mismo si la base no lo permite.
 *
 * DEPENDE DE: ui/Hoja, lib/fichaCosto.ts
 * USADO EN:   productos/CostoProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { FormAlert } from '@/components/auth/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import type { FilaPresentacion } from '@/lib/fichaCosto';

interface EliminarPresentacionProps { f: FilaPresentacion; base: string; onEliminar: (id: string) => Promise<void>; onCerrar: () => void }

export function EliminarPresentacion({ f, base, onEliminar, onCerrar }: EliminarPresentacionProps) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eliminar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await onEliminar(f.id);
      onCerrar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible eliminar la presentación.');
      setEnviando(false);
    }
  };
  return (
    <Hoja centrada titulo={`Eliminar ${nombrePresentable(f.nombre)}`} subtitulo={`Contiene ${f.factor} ${enPlural(f.factor, base)}`} onCerrar={onCerrar} onEnviar={() => void eliminar()}>
      <p className="text-sm text-dark">Se quitarán también sus precios y códigos de barras. La existencia y el historial no cambian.</p>
      <FormAlert message={error} />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="soft" size="lg" disabled={enviando} onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" size="lg" disabled={enviando}>{enviando ? 'Eliminando…' : 'Eliminar'}</Button>
      </div>
    </Hoja>
  );
}
