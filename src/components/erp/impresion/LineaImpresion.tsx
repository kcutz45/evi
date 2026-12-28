/**
 * LineaImpresion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Debajo de «Imprimir ticket»: con qué papel y copias sale, y «Cambiar».
 *
 * POR QUÉ EXISTE: El papel se corrige donde se nota que está mal, sin salir de la venta.
 *
 * DEPENDE DE: hooks/useAjustesImpresion.ts, impresion/AjustesImpresora.tsx
 * USADO EN:   vender/CobroListo.tsx, vender/PedidoListo.tsx, caja/turno/HojaTicketVenta.tsx
 * ---------------------------------------------------------------
 */
import { useEffect, useRef, useState } from 'react';
import { useAjustesImpresion } from '@/hooks/useAjustesImpresion';
import { textoCopias, textoPapel } from '@/lib/ajustesImpresion';
import { AjustesImpresora } from './AjustesImpresora';

export function LineaImpresion() {
  const [abierto, setAbierto] = useState(false);
  const { papel, copias } = useAjustesImpresion();
  const ajustes = useRef<HTMLDivElement>(null);
  // Va al final de la ventana: sin esto se abre fuera de la vista.
  useEffect(() => { if (abierto) ajustes.current?.scrollIntoView({ block: 'nearest' }); }, [abierto]);
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span className="tabular">Papel de {textoPapel(papel)} · {textoCopias(copias)}</span>
        <button type="button" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}
          className="min-h-11 rounded-tile px-2 font-medium text-primary-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-8">
          {abierto ? 'Listo' : 'Cambiar'}
        </button>
      </div>
      {abierto && <div ref={ajustes} className="mt-1 scroll-mb-24 border-t border-line pt-3"><AjustesImpresora /></div>}
    </div>
  );
}
