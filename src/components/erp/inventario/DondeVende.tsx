/**
 * DondeVende.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «¿Desde dónde vende?»: un interruptor por ubicación
 *            (Tienda, Bodega…).
 *
 * POR QUÉ EXISTE: La compra entraba a Bodega y en Vender decía «Sin
 *            existencia», sin forma de cambiarlo (prueba con cliente,
 *            27-dic-2026).
 *
 * DEPENDE DE: components/ui/Interruptor.tsx, types/inventario.ts
 * USADO EN:   app/(erp)/inventario/page.tsx, por ListaInventario
 * ---------------------------------------------------------------
 */
'use client';

import { Store } from 'lucide-react';
import { useState } from 'react';
import { Interruptor } from '@/components/ui/Interruptor';
import type { Ubicacion } from '@/types/inventario';

interface DondeVendeProps {
  ubicaciones: Ubicacion[];
  // Devuelve el error, o null si quedó guardado.
  onCambiar: (ubicacionId: string, vendible: boolean) => Promise<string | null>;
}

export function DondeVende({ ubicaciones, onCambiar }: DondeVendeProps) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const vendibles = ubicaciones.filter((u) => u.vendible).length;
  if (ubicaciones.length < 2) return null;
  const cambiar = async (id: string, v: boolean) => {
    setGuardando(true);
    setError(await onCambiar(id, v));
    setGuardando(false);
  };
  return (
    <section aria-label="Desde dónde vende" className="flex flex-col gap-1 rounded-sheet bg-surface px-4 py-2.5 shadow-card ring-1 ring-line sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
      <p className="inline-flex items-center gap-2 text-sm font-semibold text-dark"><Store size={16} className="text-primary" aria-hidden /> ¿Desde dónde vende?</p>
      <div className="-ml-2 flex flex-wrap gap-x-3 sm:ml-0">
        {ubicaciones.map((u) => (
          // Al menos una queda encendida: sin ninguna no se podría vender.
          <Interruptor key={u.id} texto={u.nombre} valor={u.vendible} disabled={guardando || (u.vendible && vendibles === 1)}
            onCambiar={(v) => void cambiar(u.id, v)} />
        ))}
      </div>
      {error && <p role="alert" className="text-xs font-medium text-gold-ink">{error}</p>}
    </section>
  );
}
