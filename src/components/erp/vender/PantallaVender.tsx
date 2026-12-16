/**
 * PantallaVender.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La pantalla /vender: barra prominente de Cliente (F8),
 *            buscador con botón discreto «Promos» (F6), ticket editable
 *            y columna derecha con Total, Cobrar (F9) y Mini-Resumen (F7).
 *
 * POR QUÉ EXISTE: Si el vendedor agrega el 1.er producto sin haber
 *            confirmado cliente, pregunta una sola vez por venta (1 Enter
 *            = Consumidor final o buscá/registrá por NIT).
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
import type { useVender } from '@/hooks/useVender';
import { tieneMouse } from '@/lib/dispositivo';
import { construirResumen, type ResumenPedido } from '@/lib/resumenVenta';
import { RUTA_CAJA } from '@/lib/routes';
import { combosEnTicket, maxVecesCombo } from '@/lib/ticketCombo';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import { disponible } from '@/lib/ticketMadre';
import { BarraClienteVenta } from './BarraClienteVenta';
import { BuscadorVenta } from './BuscadorVenta';
import { CombosDisponibles } from './CombosDisponibles';
import { HojaClienteVenta } from './HojaClienteVenta';
import { HojaCobroConFiado } from './HojaFiado';
import { HojaProducto } from './HojaProducto';
import { HojaResumenVenta } from './HojaResumenVenta';
import { HojaVenderCombo } from './HojaVenderCombo';
import { PanelTotal } from './PanelTotal';
import { TicketVenta } from './TicketVenta';

type Venta = ReturnType<typeof useVender>;
type ModalVenta = 'cobro' | 'resumen' | 'cliente' | 'cliente-nuevo' | 'cliente-auto' | null;

function SinTurno() {
  return (
    <div className="flex flex-col items-center gap-3.5 rounded-card bg-surface px-6 py-12 text-center shadow-card ring-1 ring-line">
      <span className="grid size-12 place-items-center rounded-tile bg-track text-dark"><LockOpen size={22} strokeWidth={1.75} aria-hidden /></span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-dark">Abrí la caja para vender</h1>
        <p className="mt-1 max-w-md text-sm font-normal text-muted">Cada venta queda en el turno de la caja, para que al cerrar se pueda cuadrar.</p>
      </div>
      <Link href={RUTA_CAJA} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink shadow-card transition-colors hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
        <LockOpen size={16} strokeWidth={1.75} aria-hidden /> Ir a abrir la caja
      </Link>
    </div>
  );
}

function Ventanas({ v, empresa, modal, resumen, onAbrirCobro, alCerrar, onTerminar }: {
  v: Venta; empresa: EmpresaTicket; modal: ModalVenta; resumen: ResumenPedido;
  onAbrirCobro: () => void; alCerrar: () => void; onTerminar: () => void;
}) {
  const { ticket, abierta, combos } = v;
  const esCliente = modal === 'cliente' || modal === 'cliente-nuevo' || modal === 'cliente-auto';
  return (
    <>
      {combos.abierto && (
        <HojaVenderCombo key={combos.abierto.id} combo={combos.abierto} productos={combos.productos}
          maxVeces={maxVecesCombo(ticket.ticket, combos.abierto)}
          disponible={(p, id) => disponible(ticket.ticket, ticket.ticket.productos[p.productoId] ?? p, id)}
          onAgregar={(pedidos, veces) => { const error = combos.agregar(pedidos, veces); if (!error) alCerrar(); return error; }}
          onCerrar={() => { combos.cerrar(); alCerrar(); }} />
      )}
      {abierta && (
        <HojaProducto key={`${abierta.producto.productoId}:${abierta.presentacionId ?? ''}:${abierta.codigo ?? ''}`} abierta={abierta}
          disponible={(id) => disponible(ticket.ticket, abierta.producto, id)}
          onAgregar={(pedidos) => { const error = v.agregarDesdeVentana(pedidos); if (!error) alCerrar(); return error; }}
          onCerrar={() => { v.cerrarVentana(); alCerrar(); }} />
      )}
      {esCliente && (
        <HojaClienteVenta key={modal} companyId={v.companyId} actual={v.cliente}
          empezarCreando={modal === 'cliente-nuevo'} esSolicitudInicial={modal === 'cliente-auto'}
          onElegir={v.seleccionarCliente} onCerrar={alCerrar} />
      )}
      {modal === 'resumen' && (
        <HojaResumenVenta resumen={resumen} total={ticket.total} puedeCobrar={ticket.puedeCobrar}
          onCobrar={onAbrirCobro} onVaciar={onTerminar} onCerrar={alCerrar} />
      )}
      {modal === 'cobro' && (
        <HojaCobroConFiado total={ticket.total} empresa={empresa} resumen={resumen} cliente={v.cliente} bancos={v.bancos.bancos}
          cobrando={v.cobro.cobrando} error={v.cobro.error}
          onCobrar={v.cobrar} onFiar={v.fiar} sigueEnEspera={v.cobro.sigueEnEspera} onTerminar={onTerminar} onCerrar={alCerrar} />
      )}
    </>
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
      <BotonAtajos />
    </div>
  );
}

function usePedirClienteInicial(v: Venta, modal: ModalVenta, onAbrirAuto: () => void) {
  useEffect(() => {
    if (v.ticket.piezas > 0 && !v.clienteConfirmado && v.abierta === null && v.combos.abierto === null && modal === null) {
      onAbrirAuto();
    }
  }, [v.ticket.piezas, v.clienteConfirmado, v.abierta, v.combos.abierto, modal, onAbrirAuto]);
}

function Vendiendo({ v, empresa }: { v: Venta; empresa: EmpresaTicket }) {
  const campo = useRef<HTMLInputElement>(null);
  const [modal, setModal] = useState<ModalVenta>(null);
  const [viendoPromos, setViendoPromos] = useState(false);
  const { ticket } = v;
  const resumen = useMemo(() => construirResumen(ticket.grupos, ticket.combos), [ticket.grupos, ticket.combos]);
  const enfocar = () => { if (tieneMouse()) campo.current?.focus(); };
  useEffect(() => { enfocar(); }, []);
  usePedirClienteInicial(v, modal, () => { setViendoPromos(false); setModal('cliente-auto'); });
  const abrirCobro = () => { if (!ticket.puedeCobrar) return; setViendoPromos(false); v.buscador.limpiar(); v.cobro.cerrarError(); setModal('cobro'); };
  const abrirResumen = () => { if (resumen.items.length === 0) return; setViendoPromos(false); setModal('resumen'); };
  const abrirCliente = (nuevo = false) => { setViendoPromos(false); setModal(nuevo ? 'cliente-nuevo' : 'cliente'); };
  const cerrar = () => { setModal(null); v.cobro.cerrarError(); window.setTimeout(enfocar); };
  useAtajosVenta({
    activo: modal === null && !viendoPromos && v.abierta === null && v.combos.abierto === null,
    onBuscar: () => { setViendoPromos(false); campo.current?.focus(); campo.current?.select(); },
    onPromos: () => { if (v.combos.lista.length > 0 || v.combos.error) setViendoPromos(true); },
    onResumen: abrirResumen, onCliente: () => abrirCliente(false), onCobrar: abrirCobro,
  });
  return (
    <div className="flex min-h-[calc(100dvh-9.5rem)] flex-col gap-3 lg:min-h-0 [@media(max-height:580px)]:min-h-0 [@media(max-height:480px)]:gap-2">
      <BarraClienteVenta cliente={v.cliente} confirmado={v.clienteConfirmado}
        onBuscar={() => abrirCliente(false)} onNuevo={() => abrirCliente(true)} onLimpiar={() => v.seleccionarCliente(null)} />
      <div className="grid flex-1 grid-cols-1 content-between gap-4 lg:flex-none lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem] [@media(max-height:580px)]:content-start [@media(max-height:480px)]:gap-2.5">
        <div className="flex min-w-0 flex-col gap-3">
          <BarraBusqueda v={v} campo={campo} viendoPromos={viendoPromos}
            onAlternarPromos={() => setViendoPromos((x) => !x)} onCerrarPromos={() => { setViendoPromos(false); window.setTimeout(enfocar); }} />
          <TicketVenta grupos={ticket.grupos} combos={ticket.combos} onQuitarCombo={ticket.quitarCombo} onQuitar={ticket.quitar}
            onQuitarTodas={ticket.quitarPiezas} onSumar={ticket.sumarUno} onCambiar={ticket.cambiar} onCambiarTodas={ticket.cambiarTodas} />
        </div>
        <div className="sticky bottom-0 z-10 pb-1 lg:bottom-auto lg:top-6 lg:pb-0 [@media(max-height:580px)]:pb-0">
          <PanelTotal total={ticket.total} resumen={resumen} puedeCobrar={ticket.puedeCobrar} hayLineas={ticket.piezas > 0}
            onCobrar={abrirCobro} onAbrirResumen={abrirResumen} onVaciar={() => { v.terminarVenta(); enfocar(); }} />
        </div>
      </div>
      <Ventanas v={v} empresa={empresa} modal={modal} resumen={resumen} onAbrirCobro={abrirCobro} alCerrar={cerrar} onTerminar={() => { v.terminarVenta(); cerrar(); }} />
    </div>
  );
}

export function PantallaVender({ v, empresa }: { v: Venta; empresa: EmpresaTicket }) {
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
  return <Vendiendo v={v} empresa={empresa} />;
}
