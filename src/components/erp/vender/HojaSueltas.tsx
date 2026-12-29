/**
 * HojaSueltas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pregunta cómo se cobra una unidad cuando ya va un fardo o caja del
 *            mismo producto: sumada al pedido o aparte.
 *
 * POR QUÉ EXISTE: Regla del dueño (28-dic-2026). Dos botones y las teclas 1 y 2, para no
 *            detener la caja.
 *
 * DEPENDE DE: hooks/useUnidadesSueltas.ts, components/ui/Hoja.tsx
 * USADO EN:   components/erp/vender/VentanasVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { nombrePresentable } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Trato } from '@/lib/ticketMadre';
import type { PreguntaSueltas } from '@/lib/unidadesSueltas';

const TECLAS: Record<string, Trato | undefined> = { 1: 'pedido', 2: 'aparte' };
// La pistola escribe sus números pegados: una tecla sola se espera este rato antes de contarla.
const ESPERA_MS = 90;

function useTeclasSueltas(onElegir: (t: Trato) => void) {
  const elegir = useRef(onElegir);
  elegir.current = onElegir;
  useEffect(() => {
    let ultima = 0;
    let espera = 0;
    const alTeclear = (e: KeyboardEvent) => {
      const pegada = performance.now() - ultima < ESPERA_MS;
      ultima = performance.now();
      window.clearTimeout(espera);
      if (e.key === 'Enter' && pegada) { e.preventDefault(); return; }
      const trato = TECLAS[e.key];
      if (trato && !pegada && !e.repeat) espera = window.setTimeout(() => elegir.current(trato), ESPERA_MS);
    };
    document.addEventListener('keydown', alTeclear, true);
    return () => { window.clearTimeout(espera); document.removeEventListener('keydown', alTeclear, true); };
  }, []);
}

function Opcion({ tecla, titulo, detalle, precio, onClick }: { tecla: number; titulo: string; detalle: string; precio: number | null; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="flex min-h-16 w-full items-center gap-3 rounded-tile bg-surface px-4 py-3 text-left outline-none ring-1 ring-line transition-colors hover:bg-track focus-visible:bg-primary-soft focus-visible:ring-2 focus-visible:ring-primary">
      <kbd className="hidden size-7 flex-none place-items-center rounded-tile bg-track text-sm font-semibold text-dark lg:grid">{tecla}</kbd>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-dark">{titulo}</span>
        <span className="block text-sm text-muted">{detalle}</span>
      </span>
      <span className="tabular flex-none whitespace-nowrap text-base font-semibold text-dark">{precio === null ? 'Sin precio' : `${formatCurrency(precio)}/u`}</span>
    </button>
  );
}

interface HojaSueltasProps { pregunta: PreguntaSueltas; onElegir: (t: Trato) => void; onCerrar: () => void }

export function HojaSueltas({ pregunta: { producto, empaque, cantidad, precios }, onElegir, onCerrar }: HojaSueltasProps) {
  useTeclasSueltas(onElegir);
  const cuantas = cantidad === 1 ? 'la unidad' : `las ${cantidad} unidades`;
  return (
    <Hoja titulo={`Forma de cobro de ${cuantas}`} subtitulo={producto.nombre} onCerrar={onCerrar}>
      <div className="flex flex-col gap-2.5">
        <Opcion tecla={1} titulo="Sumar al pedido" detalle={`Precio de ${nombrePresentable(empaque).toLowerCase()}`} precio={precios.pedido} onClick={() => onElegir('pedido')} />
        <Opcion tecla={2} titulo="Aparte / consumo" detalle="Precio de menudeo" precio={precios.aparte} onClick={() => onElegir('aparte')} />
      </div>
    </Hoja>
  );
}
