/**
 * PruebaImpresion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Imprime un ticket de prueba: orillas, tildes y montos en columna.
 *
 * POR QUÉ EXISTE: Antes de cobrar hay que saber si el papel elegido es el de la impresora.
 *
 * DEPENDE DE: lib/ajustesImpresion.ts, vender/RenglonesVenta.tsx
 * USADO EN:   impresion/AjustesImpresora.tsx
 * ---------------------------------------------------------------
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { textoPapel, type Papel } from '@/lib/ajustesImpresion';
import { RenglonesVenta } from '../vender/RenglonesVenta';

const RENGLONES = [
  { texto: '5 fardos de 6 × Q88.00', monto: 440, detalles: [] },
  { texto: '1 unidad × Q14.67', monto: 14.67, detalles: [] },
];

// Se quita al terminar. El toque o la tecla son por si el equipo no avisa que terminó:
// si se quedara puesta, el siguiente ticket saldría como prueba.
function useImprimirUnaVez(onFin: () => void) {
  const fin = useRef(onFin);
  fin.current = onFin;
  useEffect(() => {
    const terminar = () => fin.current();
    // Un temporizador y no el siguiente cuadro: con la pestaña detrás, ese no llega.
    const espera = window.setTimeout(() => window.print());
    const avisos = ['afterprint', 'pointerdown', 'keydown'] as const;
    avisos.forEach((a) => window.addEventListener(a, terminar, true));
    return () => {
      window.clearTimeout(espera);
      avisos.forEach((a) => window.removeEventListener(a, terminar, true));
    };
  }, []);
}

export function PruebaImpresion({ papel, onFin }: { papel: Papel; onFin: () => void }) {
  useImprimirUnaVez(onFin);
  return createPortal(
    <div className="zona-impresion zona-prueba" aria-hidden>
      <div className={papel === 58 ? 'pagina-ticket pagina-ticket-58' : 'pagina-ticket pagina-ticket-80'}>
        <article className="bg-white p-3 font-mono text-[11px] leading-snug text-black">
          <p className="border-x-2 border-black text-center text-sm font-bold">Prueba · {textoPapel(papel)}</p>
          <p className="mt-2">Deben verse completas las dos orillas de arriba.</p>
          <p className="mt-2">Letras: á é í ó ú ñ Ñ ¿? ¡!</p>
          <div className="my-2 border-y border-dashed border-black py-2">
            <p className="font-semibold">Producto de prueba</p>
            <RenglonesVenta renglones={RENGLONES} />
          </div>
          <p className="text-center">Esto no es una venta.</p>
        </article>
      </div>
    </div>,
    document.body,
  );
}
