/**
 * VistaMuestraCompraInstante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Banco visual temporal en /muestra-compra-instante con selector
 *            de los 7 escenarios obligatorios y el flujo completo interactivo.
 *
 * POR QUÉ EXISTE: Punto 80 de docs/ANTIGRAVITY_TAREAS.md.
 *
 * DEPENDE DE: datosMuestraInstante.ts, FlujoCompraInstante.tsx
 * USADO EN:   app/(erp)/muestra-compra-instante/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { FlujoCompraInstante } from '@/components/erp/compras/compraInstante/FlujoCompraInstante';
import { cn } from '@/lib/cn';
import type { DatosCompraInstante } from '@/lib/compraInstante';
import { ESCENARIOS_COMPRA_INSTANTE } from './datosMuestraInstante';

function SelectorEscenarios({
  escenarioId,
  onElegir,
}: {
  escenarioId: string;
  onElegir: (id: string) => void;
}) {
  return (
    <header className="flex flex-col gap-2.5 rounded-card bg-gold-soft p-3.5 text-gold-ink">
      <p className="text-xs font-semibold uppercase tracking-wide">
        Muestra temporal · Compra al instante en 1 flujo (sin guardar en base)
      </p>
      <div className="flex flex-wrap gap-2">
        {ESCENARIOS_COMPRA_INSTANTE.map((e) => (
          <button key={e.id} type="button" aria-pressed={escenarioId === e.id} onClick={() => onElegir(e.id)}
            className={cn('min-h-11 rounded-tile px-3 text-xs font-semibold ring-1 transition-colors lg:min-h-9',
              escenarioId === e.id ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-dark ring-line hover:bg-light')}>
            {e.etiqueta}
          </button>
        ))}
      </div>
    </header>
  );
}

export function VistaMuestraCompraInstante() {
  const primero = ESCENARIOS_COMPRA_INSTANTE[0]!;
  const [escenarioId, setEscenarioId] = useState(primero.id);
  const [paso, setPaso] = useState(primero.pasoSugerido);
  const [datos, setDatos] = useState<DatosCompraInstante>(primero.datos);

  const elegirEscenario = (id: string) => {
    const encontrado = ESCENARIOS_COMPRA_INSTANTE.find((e) => e.id === id) ?? primero;
    setEscenarioId(encontrado.id);
    setDatos(encontrado.datos);
    setPaso(encontrado.pasoSugerido);
  };

  return (
    <div className="flex flex-col gap-5">
      <SelectorEscenarios escenarioId={escenarioId} onElegir={elegirEscenario} />
      <FlujoCompraInstante key={escenarioId} datos={datos} paso={paso} onPaso={setPaso}
        onCambiar={(parcial) => setDatos((prev) => ({ ...prev, ...parcial }))} />
    </div>
  );
}
