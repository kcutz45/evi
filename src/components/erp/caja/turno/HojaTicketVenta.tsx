/**
 * HojaTicketVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente en /caja para visualizar y reimprimir en
 *            formato térmico de 80 mm el comprobante de cualquier venta
 *            del turno (confirmada o anulada).
 *
 * POR QUÉ EXISTE: Fase 4 Parte F. Permite al cajero o encargado revisar
 *            el detalle de líneas, sabores y pagos, o imprimir copia.
 *
 * DEPENDE DE: Hoja, Button, Ticket80mm, hooks/useTicketVenta.ts
 * USADO EN:   components/erp/caja/turno/ModalesCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Loader2, Printer } from 'lucide-react';
import { LineaImpresion } from '@/components/erp/impresion/LineaImpresion';
import { ZonaTicket80mm } from '@/components/erp/vender/Ticket80mm';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useTicketVenta } from '@/hooks/useTicketVenta';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import type { VentaTurno } from '@/lib/ventaSchemas';
import { VistaTicketPantalla } from './VistaTicketPantalla';

interface HojaTicketVentaProps {
  companyId: string;
  // Solo hace falta cuál venta: también la abre la ficha del producto.
  venta: Pick<VentaTurno, 'id' | 'numero'>;
  empresa: EmpresaTicket;
  onCerrar: () => void;
}

export function HojaTicketVenta({ companyId, venta, empresa, onCerrar }: HojaTicketVentaProps) {
  const { ticket, isLoading, error, recargar } = useTicketVenta(companyId, venta.id, empresa);

  return (
    <Hoja titulo={`Comprobante ${venta.numero ?? ''}`.trim()} onCerrar={onCerrar}>
      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden />
          <span>Cargando detalle del comprobante…</span>
        </div>
      )}
      {!isLoading && error && (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-tile bg-gold-soft px-4 py-6 text-center text-gold-ink ring-1 ring-gold-dark/20">
          <p className="text-sm font-medium">{error}</p>
          <Button variant="soft" onClick={recargar}>Reintentar</Button>
        </div>
      )}
      {!isLoading && !error && ticket && (
        <>
          <ZonaTicket80mm ticket={ticket} />
          <VistaTicketPantalla ticket={ticket} />
          <LineaImpresion />
          <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex items-center justify-end gap-2 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
            <Button variant="ghost" onClick={onCerrar}>Cerrar</Button>
            <Button variant="primary" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()} autoFocus>
              Imprimir ticket
            </Button>
          </div>
        </>
      )}
    </Hoja>
  );
}
