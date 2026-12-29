/**
 * BotonDespues.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Guardar y seguir después»: deja el pedido a medias en la base.
 *
 * POR QUÉ EXISTE: Está en el ticket y al confirmar; debe verse igual en los dos.
 *
 * DEPENDE DE: —
 * USADO EN:   TicketCompra, PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
export interface GuardarDespues { texto: string; enviando: boolean; onClick: () => void }

export function BotonDespues({ despues }: { despues: GuardarDespues }) {
  return (
    <button type="button" onClick={despues.onClick} disabled={despues.enviando}
      className="inline-flex min-h-11 w-full items-center justify-center whitespace-nowrap rounded-tile bg-surface px-4 text-sm font-semibold text-dark ring-1 ring-line hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60">
      {despues.enviando ? 'Guardando…' : despues.texto}
    </button>
  );
}
