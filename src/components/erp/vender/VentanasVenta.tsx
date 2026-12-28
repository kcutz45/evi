/**
 * VentanasVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hojas modales de /vender (combos, producto con sabores o
 *            presentaciones, cliente por NIT, resumen ampliado y cobro).
 *
 * POR QUÉ EXISTE: Separa el bloque de diálogos de PantallaVender.tsx para
 *            mantener cada archivo por debajo de 170 líneas.
 *
 * DEPENDE DE: HojaVenderCombo, HojaProducto, HojaClienteVenta,
 *             HojaResumenVenta, CobroVenta, lib/ticketCombo, lib/ticketMadre
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { useVender } from '@/hooks/useVender';
import { PEDIDOS_ACTIVOS } from '@/lib/pedidosCliente';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { maxVecesCombo } from '@/lib/ticketCombo';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import { disponible } from '@/lib/ticketMadre';
import { CobroVenta, type MomentoCobro } from './CobroVenta';
import { HojaClienteVenta } from './HojaClienteVenta';
import { HojaProducto } from './HojaProducto';
import { HojaResumenVenta } from './HojaResumenVenta';
import { HojaSueltas } from './HojaSueltas';
import { HojaVenderCombo } from './HojaVenderCombo';

export type ModalVenta = 'cobro' | 'resumen' | 'cliente' | 'cliente-cobro' | null;

interface VentanasVentaProps {
  v: ReturnType<typeof useVender>;
  empresa: EmpresaTicket;
  modal: ModalVenta;
  resumen: ResumenPedido;
  // «Cobrar después»: solo a quien tiene el permiso.
  puedeDespues: boolean;
  puedePrecios: boolean;
  onAbrirCobro: () => void;
  onClienteDesdeCobro: () => void;
  alCerrar: () => void;
  onTerminar: () => void;
}

function VentanaCombo({ v: { ticket, combos }, alCerrar }: Pick<VentanasVentaProps, 'v' | 'alCerrar'>) {
  if (!combos.abierto) return null;
  return (
    <HojaVenderCombo key={combos.abierto.id} combo={combos.abierto} productos={combos.productos}
      maxVeces={maxVecesCombo(ticket.ticket, combos.abierto)}
      disponible={(p, id) => disponible(ticket.ticket, ticket.ticket.productos[p.productoId] ?? p, id)}
      onAgregar={(pedidos, veces) => { const error = combos.agregar(pedidos, veces); if (!error) alCerrar(); return error; }}
      onCerrar={() => { combos.cerrar(); alCerrar(); }} />
  );
}

export function VentanasVenta({ v, empresa, modal, resumen, puedeDespues, puedePrecios, onAbrirCobro, onClienteDesdeCobro, alCerrar: cerrar, onTerminar: terminar }: VentanasVentaProps) {
  const [momento, setMomento] = useState<MomentoCobro>('ahora');
  const alCerrar = () => { setMomento('ahora'); cerrar(); };
  const onTerminar = () => { setMomento('ahora'); terminar(); };
  const { ticket, abierta, sueltas } = v;
  const esCliente = modal === 'cliente' || modal === 'cliente-cobro';
  return (
    <>
      <VentanaCombo v={v} alCerrar={alCerrar} />
      {abierta && (
        <HojaProducto key={`${abierta.producto.productoId}:${abierta.presentacionId ?? ''}:${abierta.codigo ?? ''}`} abierta={abierta}
          disponible={(id) => disponible(ticket.ticket, abierta.producto, id)}
          onAgregar={(pedidos) => { const error = v.agregarDesdeVentana(pedidos); if (!error) alCerrar(); return error; }}
          onCerrar={() => { v.cerrarVentana(); alCerrar(); }} />
      )}
      {sueltas.pregunta && (
        <HojaSueltas pregunta={sueltas.pregunta} onElegir={(t) => { sueltas.responder(t); alCerrar(); }} onCerrar={() => { sueltas.cancelar(); alCerrar(); }} />
      )}
      {esCliente && (
        <HojaClienteVenta key={modal} companyId={v.companyId} actual={v.cliente} puedePrecios={puedePrecios}
          onElegir={v.seleccionarCliente} onCerrar={modal === 'cliente-cobro' ? onAbrirCobro : alCerrar}
          onEscanear={modal === 'cliente' ? (c) => void v.alEnter(c) : undefined} />
      )}
      {modal === 'resumen' && (
        <HojaResumenVenta resumen={resumen} total={ticket.total} puedeCobrar={ticket.puedeCobrar}
          onCobrar={onAbrirCobro} onVaciar={onTerminar} onCerrar={alCerrar} />
      )}
      {/* Al cambiar de cliente, el cobro espera los precios nuevos. */}
      {modal === 'cobro' && !v.cambiandoPrecios && (
        <CobroVenta titulo="Terminar venta" total={ticket.total} empresa={empresa} resumen={resumen} cliente={v.cliente} bancos={v.bancos.bancos}
          cobrando={v.cobro.cobrando} error={v.cobro.error} momento={momento} onMomento={(m) => { v.cobro.cerrarError(); setMomento(m); }}
          onCobrar={v.cobrar} onPorRecaudar={puedeDespues ? v.porRecaudar : null} onPedir={PEDIDOS_ACTIVOS ? v.pedir : null}
          onFiar={v.fiar} sigueEnEspera={v.cobro.sigueEnEspera} onCambiarCliente={onClienteDesdeCobro} onTerminar={onTerminar} onCerrar={alCerrar} />
      )}
    </>
  );
}
