/**
 * useCompartirTicket.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: «Mandar ticket»: convierte el ticket del pedido en imagen y
 *            abre el menú de compartir del celular (WhatsApp y otros);
 *            donde no se puede compartir archivos (PC), la descarga.
 *
 * POR QUÉ EXISTE: El dueño quiere mandarle al proveedor un ticket además
 *            del mensaje de texto (ronda 19). El componente solo dibuja el
 *            ticket (TicketPedido.tsx) y le pasa la referencia del <svg>.
 *
 * DEPENDE DE: lib/imagenSvg.ts
 * USADO EN:   components/erp/compras/pedidos/HojaMandarPedido.tsx (ronda 19)
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useRef, useState } from 'react';
import { bajarArchivo, svgAPng } from '@/lib/imagenSvg';

/** compartido: se abrió el menú de compartir · bajado: quedó en Descargas · null: nada todavía. */
export type ResultadoTicket = 'compartido' | 'bajado' | null;

function puedeCompartir(archivo: File): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [archivo] });
}

// Cerrar el menú de compartir sin elegir nada no es un error.
const esCancelado = (err: unknown) => err instanceof DOMException && err.name === 'AbortError';

/** nombre: sin extensión, ej. «Pedido PE-000007». */
export function useCompartirTicket(nombre: string) {
  // El <svg> del ticket: <svg ref={ticket.ref} …>.
  const ref = useRef<SVGSVGElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoTicket>(null);

  const mandar = useCallback(async () => {
    if (!ref.current) return;
    setEnviando(true);
    setError(null);
    try {
      const png = await svgAPng(ref.current);
      const archivo = new File([png], `${nombre}.png`, { type: 'image/png' });
      if (puedeCompartir(archivo)) {
        await navigator.share({ files: [archivo], title: nombre });
        setResultado('compartido');
      } else {
        bajarArchivo(archivo, archivo.name);
        setResultado('bajado');
      }
    } catch (err) {
      if (!esCancelado(err)) setError(err instanceof Error ? err.message : 'No fue posible armar el ticket.');
    } finally {
      setEnviando(false);
    }
  }, [nombre]);

  return { ref, mandar, enviando, error, resultado, cerrarError: () => setError(null) };
}
