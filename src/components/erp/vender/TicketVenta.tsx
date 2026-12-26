/**
 * TicketVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta principal de «Venta actual» en /vender: lista
 *            editable de combos y productos o, vacía, guía con
 *            accesos rápidos suaves (Buscar, Promos, Cliente, + NIT).
 *
 * POR QUÉ EXISTE: Aprovecha todo el alto del panel izquierdo sin dejar
 *            media pantalla vacía y facilita tocar o teclear atajos.
 *
 * DEPENDE DE: LineaMadre.tsx, ComboEnTicket.tsx, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
import { Gift, ScanBarcode, ShoppingCart, UserPlus, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { GrupoCombo } from '@/lib/ticketCombo';
import { ComboEnTicket } from './ComboEnTicket';
import { LineaMadre } from './LineaMadre';

interface TicketVentaProps {
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[];
  combos: GrupoCombo[];
  promosCount?: number;
  onQuitarCombo: (no: number) => void;
  onQuitar: (piezaId: number) => void;
  onQuitarTodas: (ids: number[]) => void;
  onSumar: (productoId: string, varianteId: string, presentacionId: string) => boolean;
  onCambiar: (piezaId: number, presentacionId: string) => boolean;
  onCambiarTodas: (ids: number[], presentacionId: string) => boolean;
  onEnfocarBuscador?: () => void;
  onAbrirPromos?: () => void;
  onElegirCliente?: () => void;
  onNuevoCliente?: () => void;
}

interface BotonAccesoProps {
  Icon: LucideIcon;
  titulo: string;
  subtitulo: string;
  tecla?: string;
  tono: string;
  deshabilitado?: boolean;
  onClick?: () => void;
}

function BotonAcceso({ Icon, titulo, subtitulo, tecla, tono, deshabilitado = false, onClick }: BotonAccesoProps) {
  return (
    <button type="button" tabIndex={-1} disabled={deshabilitado || !onClick} onClick={onClick}
      className={cn('flex min-h-11 flex-col items-start gap-2 rounded-tile p-3 text-left transition hover:brightness-95 disabled:cursor-default disabled:opacity-55', tono)}>
      <span className="flex w-full items-center justify-between gap-2">
        <span className="grid size-9 place-items-center rounded-tile bg-surface text-dark shadow-card"><Icon size={17} strokeWidth={1.85} aria-hidden /></span>
        {tecla && <kbd className="rounded bg-surface/80 px-1.5 py-0.5 text-xs font-medium text-muted ring-1 ring-line">{tecla}</kbd>}
      </span>
      <span>
        <span className="block text-sm font-semibold leading-tight text-dark">{titulo}</span>
        <span className="mt-0.5 block text-xs text-muted">{subtitulo}</span>
      </span>
    </button>
  );
}

function AccesosRapidos({
  promosCount = 0,
  onEnfocarBuscador,
  onAbrirPromos,
  onElegirCliente,
  onNuevoCliente,
}: Pick<TicketVentaProps, 'promosCount' | 'onEnfocarBuscador' | 'onAbrirPromos' | 'onElegirCliente' | 'onNuevoCliente'>) {
  return (
    <div className="hidden w-full max-w-2xl grid-cols-2 gap-2.5 pt-2 sm:grid xl:grid-cols-4 [@media(max-height:540px)]:hidden">
      <BotonAcceso Icon={ScanBarcode} titulo="Escanear" subtitulo="Buscador arriba" tecla="F2"
        tono="bg-primary-soft ring-1 ring-primary/15" onClick={onEnfocarBuscador} />
      <BotonAcceso Icon={Gift} titulo="Promos" subtitulo={promosCount === 1 ? '1 activa' : promosCount > 1 ? `${promosCount} activas` : 'Sin promos'} tecla="F6"
        tono="bg-mint-soft ring-1 ring-mint/25" deshabilitado={promosCount === 0} onClick={onAbrirPromos} />
      <BotonAcceso Icon={UserRound} titulo="Elegir cliente" subtitulo="Buscar o vender a crédito" tecla="F8"
        tono="bg-gold-soft ring-1 ring-gold/25" onClick={onElegirCliente} />
      <BotonAcceso Icon={UserPlus} titulo="Cliente nuevo" subtitulo="Agregar NIT"
        tono="bg-light ring-1 ring-line" onClick={onNuevoCliente} />
    </div>
  );
}

function VacioTicket(props: Pick<TicketVentaProps, 'promosCount' | 'onEnfocarBuscador' | 'onAbrirPromos' | 'onElegirCliente' | 'onNuevoCliente'>) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-7 text-center sm:px-6 sm:py-10">
      <span className="grid size-12 place-items-center rounded-tile bg-primary-soft text-primary">
        <ScanBarcode size={22} strokeWidth={1.8} aria-hidden />
      </span>
      <div>
        <p className="text-base font-semibold tracking-tight text-dark">Escanee o busque un producto</p>
        <p className="mt-1 max-w-lg text-sm font-normal text-muted">
          Los productos con código o presentación única se suman directo al ticket. Si tiene sabores o presentaciones, seleccione cuántas lleva.
        </p>
      </div>
      <AccesosRapidos {...props} />
    </div>
  );
}

export function TicketVenta(props: TicketVentaProps) {
  const { grupos, combos } = props;
  const totalItems = grupos.length + combos.length;
  const vacio = totalItems === 0;
  return (
    <section aria-label="Venta actual" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-dark">
          <ShoppingCart size={16} className="text-primary" aria-hidden /> Venta actual
        </span>
        <span className={cn('tabular rounded-full px-2.5 py-0.5 text-xs font-medium', vacio ? 'bg-light text-muted' : 'bg-primary-soft text-primary')}>
          {vacio ? 'Listo para escanear' : `${totalItems} ${totalItems === 1 ? 'ítem' : 'ítems'}`}
        </span>
      </header>
      {vacio ? (
        <VacioTicket promosCount={props.promosCount} onEnfocarBuscador={props.onEnfocarBuscador}
          onAbrirPromos={props.onAbrirPromos} onElegirCliente={props.onElegirCliente} onNuevoCliente={props.onNuevoCliente} />
      ) : (
        <ul aria-label="Ticket" className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3.5">
          {combos.map((g) => <ComboEnTicket key={g.instancia.no} grupo={g} onQuitar={props.onQuitarCombo} />)}
          {grupos.map((g) => (
            <LineaMadre key={g.producto.productoId} producto={g.producto} lineas={g.lineas}
              onQuitar={props.onQuitar} onQuitarTodas={props.onQuitarTodas} onSumar={props.onSumar}
              onCambiar={props.onCambiar} onCambiarTodas={props.onCambiarTodas} />
          ))}
        </ul>
      )}
    </section>
  );
}
