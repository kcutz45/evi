/**
 * PantallaVender.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La pantalla /vender: barra prominente de Cliente (F8),
 *            buscador con botón discreto «Promos» (F6), ticket editable
 *            y columna derecha con Total, Cobrar (F9) y mini-resumen (F7).
 *
 * POR QUÉ EXISTE: Todo lo de una venta a la vista. El cliente ya no se
 *            pregunta al agregar el primer producto (interrumpía): se ve
 *            aquí y otra vez al cobrar.
 *
 * DEPENDE DE: BarraClienteVenta, BuscadorVenta, CombosDisponibles,
 *             TicketVenta, PanelTotal, HojaProducto, HojaVenderCombo,
 *             HojaResumenVenta, HojaClienteVenta, HojaCobro
 * USADO EN:   app/(erp)/vender/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { LockOpen } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BotonAtajos } from '@/components/erp/BotonAtajos';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { Button } from '@/components/ui/Button';
import { useAtajosVenta } from '@/hooks/useAtajosVenta';
import { usePedirCliente } from '@/hooks/usePedirCliente';
import type { useVender } from '@/hooks/useVender';
import { tieneMouse } from '@/lib/dispositivo';
import { construirResumen, type ResumenPedido } from '@/lib/resumenVenta';
import { RUTA_CAJA } from '@/lib/routes';
import { esConsumidorFinal } from '@/lib/clientesVenta';
import { idsDeProductos } from '@/lib/cantidadTicket';
import { combosEnTicket, maxVecesCombo } from '@/lib/ticketCombo';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import { disponible } from '@/lib/ticketMadre';
import { BarraClienteVenta } from './BarraClienteVenta';
import { BuscadorVenta } from './BuscadorVenta';
import { CombosDisponibles } from './CombosDisponibles';
import { DatosVenta } from './DatosVenta';
import { EscanearCamara } from './HojaCamara';
import { PanelTotal } from './PanelTotal';
import { SugerenciasCliente } from './SugerenciasCliente';
import { TicketVenta } from './TicketVenta';
import { VentanasVenta, type ModalVenta } from './VentanasVenta';

type Venta = ReturnType<typeof useVender>;
interface PantallaVenderProps { v: Venta; empresa: EmpresaTicket; puedeDespues: boolean; puedePrecios: boolean }

function SinTurno() {
  return (
    <div className="flex flex-col items-center gap-3.5 rounded-sheet bg-surface px-6 py-12 text-center shadow-card ring-1 ring-line">
      <span className="grid size-12 place-items-center rounded-tile bg-track text-dark"><LockOpen size={22} strokeWidth={1.75} aria-hidden /></span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-dark">Abra la caja para vender</h1>
        <p className="mt-1 max-w-md text-sm font-normal text-muted">Las ventas se registran en el turno de la caja.</p>
      </div>
      <Link href={RUTA_CAJA} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink shadow-card transition-colors hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
        <LockOpen size={16} strokeWidth={1.75} aria-hidden /> Ir a abrir la caja
      </Link>
    </div>
  );
}

function BarraBusqueda({ v, campo, viendoPromos, onAlternarPromos, onCerrarPromos }: {
  v: Venta; campo: React.RefObject<HTMLInputElement>; viendoPromos: boolean;
  onAlternarPromos: () => void; onCerrarPromos: () => void;
}) {
  const { ticket } = v;
  return (
    <div className="relative flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <BuscadorVenta ref={campo} texto={v.buscador.texto} cantidad={v.buscador.cantidad} resultado={v.buscador.resultado} buscando={v.buscador.buscando} error={v.buscador.error}
          onTexto={v.buscador.setTexto} onEnter={() => void v.alEnter()} onElegir={v.elegir} onElegirPresentacion={v.elegirPresentacion} onLimpiar={v.buscador.limpiar} />
      </div>
      <CombosDisponibles combos={v.combos.lista} abierto={viendoPromos}
        enTicket={(c) => combosEnTicket(ticket.ticket, c)} maxVeces={(c) => maxVecesCombo(ticket.ticket, c)}
        error={v.combos.error} onAlternar={onAlternarPromos} onCerrar={onCerrarPromos}
        onAbrir={v.combos.abrir} onReintentar={v.combos.recargar} />
      <EscanearCamara onCodigo={(c) => void v.alEnter(c)} />
      <BotonAtajos />
    </div>
  );
}

// Lo que suele llevar el cliente elegido; sin cliente con nombre, nada.
function SugerenciasDeVenta({ v }: { v: Venta }) {
  if (!v.cliente || esConsumidorFinal(v.cliente)) return null;
  return <SugerenciasCliente companyId={v.companyId} cliente={v.cliente} enTicket={idsDeProductos(v.ticket.ticket)} onAgregar={v.elegirPresentacion} />;
}

// Al cambiar una línea, su renglón se vuelve a crear y el foco se pierde: regresa al buscador.
const MS_FOCO = 60;
function conFoco<A extends unknown[]>(accion: (...a: A) => boolean, enfocar: () => void) {
  return (...a: A): boolean => {
    const hecho = accion(...a);
    if (hecho) window.setTimeout(() => { if (document.activeElement === document.body) enfocar(); }, MS_FOCO);
    return hecho;
  };
}

function GridVenta({
  v, campo, viendoPromos, resumen, onAlternarPromos, onCerrarPromos, onAbrirCliente, onAbrirCobro, onAbrirResumen, onEnfocar,
}: {
  v: Venta; campo: React.RefObject<HTMLInputElement>; viendoPromos: boolean; resumen: ResumenPedido;
  onAlternarPromos: () => void; onCerrarPromos: () => void; onAbrirCliente: () => void;
  onAbrirCobro: () => void; onAbrirResumen: () => void; onEnfocar: () => void;
}) {
  const { ticket } = v;
  const cliente = <BarraClienteVenta cliente={v.cliente} onBuscar={onAbrirCliente} onLimpiar={() => v.seleccionarCliente(null)} />;
  return (
    <div className="grid flex-1 grid-cols-1 content-between gap-4 lg:min-h-0 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:content-stretch lg:items-stretch xl:grid-cols-[minmax(0,1fr)_22.5rem] 2xl:grid-cols-[minmax(0,1fr)_24.5rem] [@media(max-height:580px)]:content-start [@media(max-height:480px)]:gap-2.5">
      {/* En PC el alto es el de la pantalla: el ticket se desplaza por dentro y Cobrar queda a la vista. */}
      <div className="flex min-w-0 flex-col gap-3 lg:min-h-0">
        <BarraBusqueda v={v} campo={campo} viendoPromos={viendoPromos} onAlternarPromos={onAlternarPromos} onCerrarPromos={onCerrarPromos} />
        <TicketVenta clienteSlot={cliente} grupos={ticket.grupos} combos={ticket.combos}
          libres={(p, id) => disponible(ticket.ticket, p, id)} onPonerPrecio={ticket.ponerPrecio} esBajoCosto={v.costos.esBajo}
          onQuitarCombo={ticket.quitarCombo} onQuitar={ticket.quitar} onQuitarTodas={ticket.quitarPiezas}
          onSumar={ticket.sumarUno} onCambiar={ticket.cambiar} onCambiarTodas={ticket.cambiarTodas} onPonerCantidad={conFoco(ticket.ponerCantidad, onEnfocar)}
          onAgregarMas={() => campo.current?.focus()} />
      </div>
      <div className="sticky bottom-0 z-10 pb-1 lg:static lg:min-h-0 lg:pb-0 [@media(max-height:580px)]:pb-0 [@media(max-height:480px)]:static">
        <PanelTotal total={ticket.total} resumen={resumen} puedeCobrar={v.puedeCobrar} motivo={v.costos.frena} hayLineas={ticket.piezas > 0}
          clienteSlot={cliente} extraSlot={<SugerenciasDeVenta v={v} />}
          onCobrar={onAbrirCobro} onAbrirResumen={onAbrirResumen}
          onVaciar={() => { v.terminarVenta(); onEnfocar(); }} />
      </div>
    </div>
  );
}

function Vendiendo({ v, empresa, puedeDespues, puedePrecios }: PantallaVenderProps) {
  const campo = useRef<HTMLInputElement>(null);
  const [modal, setModal] = useState<ModalVenta>(null);
  const [viendoPromos, setViendoPromos] = useState(false);
  const { ticket } = v;
  const { turno, caja } = v.caja.data;
  const resumen = useMemo(() => construirResumen(ticket.grupos, ticket.combos, ticket.ticket.ubicaciones), [ticket.grupos, ticket.combos, ticket.ticket.ubicaciones]);
  // Con una ventana abierta el teclado es de ella.
  const enfocar = () => { if (tieneMouse() && !document.querySelector('[role="dialog"]')) campo.current?.focus(); };
  useEffect(() => { enfocar(); }, []);
  const abrirCobro = () => { if (!v.puedeCobrar) return; setViendoPromos(false); v.buscador.limpiar(); v.cobro.cerrarError(); setModal('cobro'); };
  const abrirResumen = () => { if (resumen.items.length === 0) return; setViendoPromos(false); setModal('resumen'); };
  const abrir = (m: ModalVenta) => { setViendoPromos(false); setModal(m); };
  const elegirCliente = () => abrir('cliente');
  usePedirCliente(ticket.piezas, v.cliente !== null, elegirCliente);
  const cerrar = () => { setModal(null); v.cobro.cerrarError(); window.setTimeout(enfocar); };
  useAtajosVenta({
    activo: modal === null && !viendoPromos && v.abierta === null && v.sueltas.pregunta === null && v.combos.abierto === null,
    onBuscar: () => { setViendoPromos(false); campo.current?.focus(); campo.current?.select(); },
    onPromos: () => { if (v.combos.lista.length > 0 || v.combos.error) setViendoPromos(true); },
    onResumen: abrirResumen, onCliente: elegirCliente, onCobrar: abrirCobro,
  });
  return (
    <div className="flex min-h-[calc(100dvh-6.75rem)] flex-col gap-3 lg:h-[calc(100dvh-4.5rem)] lg:min-h-0 [@media(max-height:580px)]:min-h-0 [@media(max-height:480px)]:gap-2">
      <DatosVenta numero={(turno?.ventas ?? 0) + (turno?.anuladas ?? 0) + 1} vende={empresa.atiende ?? null} caja={caja?.nombre ?? 'Caja'} />
      <GridVenta v={v} campo={campo} viendoPromos={viendoPromos} resumen={resumen}
        onAlternarPromos={() => setViendoPromos((x) => !x)}
        onCerrarPromos={() => { setViendoPromos(false); window.setTimeout(enfocar); }}
        onAbrirCliente={elegirCliente} onAbrirCobro={abrirCobro} onAbrirResumen={abrirResumen} onEnfocar={enfocar} />
      <VentanasVenta v={v} empresa={empresa} puedeDespues={puedeDespues} puedePrecios={puedePrecios} modal={modal} resumen={resumen} onAbrirCobro={abrirCobro} onClienteDesdeCobro={() => abrir('cliente-cobro')} alCerrar={cerrar} onTerminar={() => { v.terminarVenta(); cerrar(); }} />
    </div>
  );
}

export function PantallaVender({ v, empresa, puedeDespues, puedePrecios }: PantallaVenderProps) {
  const { caja } = v;
  if (caja.isLoading && !caja.data.caja) return <EsqueletoLista />;
  if (caja.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
        <p className="font-semibold">{caja.error}</p>
        <Button variant="soft" onClick={caja.recargar}>Reintentar</Button>
      </div>
    );
  }
  if (!v.turno) return <SinTurno />;
  return <Vendiendo v={v} empresa={empresa} puedeDespues={puedeDespues} puedePrecios={puedePrecios} />;
}
