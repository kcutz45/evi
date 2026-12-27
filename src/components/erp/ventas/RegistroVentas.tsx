/**
 * RegistroVentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Registro de ventas de un día: total vendido, efectivo, otras
 *            formas de pago, por cobrar, y la lista de ventas con su detalle
 *            y su comprobante.
 *
 * POR QUÉ EXISTE: «No tengo registro de ventas, solo el reporte» (dueño,
 *            27-dic-2026). Anular sigue en Caja, donde está el turno abierto.
 *
 * DEPENDE DE: hooks/useRegistroVentas.ts (solo el tipo), lib/registroVentas.ts,
 *             ./ListaRegistro.tsx, caja/turno/HojaDetalleVenta.tsx, HojaTicketVenta.tsx
 * USADO EN:   app/(erp)/ventas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, ChevronLeft, ChevronRight, CreditCard, HandCoins, ReceiptText, Search, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { BuscadorConFiltro } from '@/components/erp/BuscadorConFiltro';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { TarjetasCifra, type CifraResumen } from '@/components/erp/TarjetaCifra';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { RegistroVentasDia } from '@/hooks/useRegistroVentas';
import { enPlural } from '@/lib/catalogo';
import { nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import { aVentaTurno } from '@/lib/historialCaja';
import { filtrarRegistro, opcionesRegistro, resumenRegistro, type FiltroRegistro, type ResumenRegistro, type VentaRegistrada } from '@/lib/registroVentas';
import { etiquetaPeriodo } from '@/lib/reporteVentas';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import { HojaDetalleVenta } from '../caja/turno/HojaDetalleVenta';
import { HojaTicketVenta } from '../caja/turno/HojaTicketVenta';
import { ListaRegistro } from './ListaRegistro';

const FLECHA = 'grid size-11 flex-none place-items-center rounded-tile bg-surface text-dark ring-1 ring-line transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 lg:size-10';

function ElegirDia({ r }: { r: RegistroVentasDia }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <h2 className="text-base font-semibold text-dark md:text-lg" aria-live="polite">{etiquetaPeriodo({ modo: 'dia', inicio: r.dia }, r.hoy)}</h2>
      <div className="flex items-center gap-2">
        <button type="button" onClick={r.anterior} aria-label="Día anterior" className={FLECHA}><ChevronLeft size={18} aria-hidden /></button>
        <div className="min-w-0 flex-1 sm:w-44 sm:flex-none"><Input type="date" aria-label="Elegir día" value={r.dia} max={r.hoy} onChange={(e) => r.elegirDia(e.target.value)} /></div>
        <button type="button" onClick={r.siguiente} disabled={r.dia >= r.hoy} aria-label="Día siguiente" className={FLECHA}><ChevronRight size={18} aria-hidden /></button>
      </div>
    </div>
  );
}

function cifrasDe(s: ResumenRegistro): CifraResumen[] {
  const efectivo = s.porForma.find((p) => p.forma === 'efectivo')?.monto ?? 0;
  const otras = s.porForma.filter((p) => p.forma !== 'efectivo');
  return [
    { titulo: 'Total vendido', valor: formatCurrency(s.total), detalle: `${s.ventas} ${enPlural(s.ventas, 'venta')}`, Icon: TrendingUp,
      marca: s.anuladas > 0 ? { texto: `${s.anuladas} ${enPlural(s.anuladas, 'anulada')}`, tono: 'aviso' } : undefined },
    { titulo: 'En efectivo', valor: formatCurrency(efectivo), detalle: 'Cobrado de estas ventas', Icon: Banknote },
    { titulo: 'Tarjeta y otros', valor: formatCurrency(otras.reduce((t, p) => t + p.monto, 0)), Icon: CreditCard,
      detalle: otras.length > 0 ? otras.map((p) => `${nombreFormaPago(p.forma)} ${formatCurrency(p.monto)}`).join(' · ') : 'Sin otros pagos' },
    { titulo: 'Por cobrar', valor: formatCurrency(s.porCobrar), Icon: HandCoins,
      detalle: s.aCredito > 0 ? `${s.aCredito} ${enPlural(s.aCredito, 'venta')} al crédito` : 'Todo cobrado' },
  ];
}

function VentasDelDia({ r, vendedores, onAbrir }: { r: RegistroVentasDia; vendedores: ReadonlyMap<string, string>; onAbrir: (v: VentaRegistrada) => void }) {
  const [texto, setTexto] = useState('');
  const [elegido, setFiltro] = useState<FiltroRegistro>('todas');
  const resumen = resumenRegistro(r.ventas);
  const opciones = opcionesRegistro(resumen);
  const filtro = opciones.some((o) => o.valor === elegido) ? elegido : 'todas';
  const visibles = filtrarRegistro(r.ventas, filtro, texto);
  if (r.ventas.length === 0) {
    return <VacioErp Icon={ReceiptText} titulo="Sin ventas este día" mensaje="Las ventas aparecen aquí al cobrarlas." />;
  }
  return (
    <>
      <TarjetasCifra cifras={cifrasDe(resumen)} etiqueta="Resumen del día" />
      <BuscadorConFiltro etiqueta="Buscar venta" placeholder="Cliente, NIT o comprobante" texto={texto} onTexto={setTexto}
        filtro={filtro} onFiltro={setFiltro} opciones={opciones} />
      {visibles.length > 0
        ? <ListaRegistro ventas={visibles} vendedores={vendedores} onAbrir={onAbrir} />
        : <VacioErp compacto Icon={Search} mensaje="Ninguna venta coincide." />}
    </>
  );
}

interface RegistroVentasProps { companyId: string; empresa: EmpresaTicket; r: RegistroVentasDia; vendedores: ReadonlyMap<string, string> }

export function RegistroVentas({ companyId, empresa, r, vendedores }: RegistroVentasProps) {
  const [abierta, setAbierta] = useState<{ venta: VentaRegistrada; ticket: boolean } | null>(null);
  const cerrar = () => setAbierta(null);
  return (
    <div className="flex flex-col gap-4">
      <ElegirDia r={r} />
      {r.error && <VacioErp Icon={ReceiptText} titulo="No fue posible cargar las ventas" mensaje={r.error} accion={<Button variant="soft" onClick={r.recargar}>Reintentar</Button>} />}
      {!r.error && r.isLoading && <EsqueletoLista />}
      {!r.error && !r.isLoading && <VentasDelDia key={r.dia} r={r} vendedores={vendedores} onAbrir={(venta) => setAbierta({ venta, ticket: false })} />}
      {abierta && !abierta.ticket && (
        <HojaDetalleVenta companyId={companyId} venta={aVentaTurno(abierta.venta)} empresa={empresa} puedeAnularAhora={false}
          onImprimir={() => setAbierta({ ...abierta, ticket: true })} onAnular={cerrar} onCerrar={cerrar} />
      )}
      {abierta?.ticket && <HojaTicketVenta companyId={companyId} venta={abierta.venta} empresa={empresa} onCerrar={cerrar} />}
    </div>
  );
}
