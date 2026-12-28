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
 *             HojaResumenVenta, HojaFiado, lib/ticketCombo, lib/ticketMadre
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import type { useVender } from '@/hooks/useVender';
import { formatCurrency } from '@/lib/formatCurrency';
import { cuantosLleva } from '@/lib/productosVista';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { maxVecesCombo } from '@/lib/ticketCombo';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import { disponible } from '@/lib/ticketMadre';
import { HojaClienteVenta } from './HojaClienteVenta';
import { HojaCobroConFiado } from './HojaFiado';
import { HojaProducto } from './HojaProducto';
import { HojaResumenVenta } from './HojaResumenVenta';
import { HojaVenderCombo } from './HojaVenderCombo';
import { ProductosVista } from './ProductosVista';

export type ModalVenta = 'cobro' | 'resumen' | 'cliente' | 'cliente-cobro' | 'productos' | null;

interface VentanasVentaProps {
  v: ReturnType<typeof useVender>;
  empresa: EmpresaTicket;
  modal: ModalVenta;
  resumen: ResumenPedido;
  onAbrirCobro: () => void;
  onClienteDesdeCobro: () => void;
  alCerrar: () => void;
  onTerminar: () => void;
}

// Se queda abierta para tocar varios; lo que pide presentación abre su propia ventana.
function HojaAgregar({ v, onCerrar }: { v: ReturnType<typeof useVender>; onCerrar: () => void }) {
  return (
    <Hoja lateral titulo="Agregar productos" subtitulo="Toque los que lleva." onCerrar={onCerrar}>
      <ProductosVista vista={v.vista} enTicket={cuantosLleva(v.ticket.grupos)} onElegir={v.elegirDeVista} />
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-auto border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button type="button" variant="primary" size="lg" fullWidth onClick={onCerrar}>Listo · {formatCurrency(v.ticket.total)}</Button>
      </div>
    </Hoja>
  );
}

export function VentanasVenta({ v, empresa, modal, resumen, onAbrirCobro, onClienteDesdeCobro, alCerrar, onTerminar }: VentanasVentaProps) {
  const { ticket, abierta, combos } = v;
  const esCliente = modal === 'cliente' || modal === 'cliente-cobro';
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
          onElegir={v.seleccionarCliente} onCerrar={modal === 'cliente-cobro' ? onAbrirCobro : alCerrar} />
      )}
      {modal === 'productos' && !abierta && <HojaAgregar v={v} onCerrar={alCerrar} />}
      {modal === 'resumen' && (
        <HojaResumenVenta resumen={resumen} total={ticket.total} puedeCobrar={ticket.puedeCobrar}
          onCobrar={onAbrirCobro} onVaciar={onTerminar} onCerrar={alCerrar} />
      )}
      {/* Al cambiar de cliente, el cobro espera los precios nuevos. */}
      {modal === 'cobro' && !v.cambiandoPrecios && (
        <HojaCobroConFiado total={ticket.total} empresa={empresa} resumen={resumen} cliente={v.cliente} bancos={v.bancos.bancos}
          cobrando={v.cobro.cobrando} error={v.cobro.error}
          onCobrar={v.cobrar} onFiar={v.fiar} sigueEnEspera={v.cobro.sigueEnEspera} onCambiarCliente={onClienteDesdeCobro} onTerminar={onTerminar} onCerrar={alCerrar} />
      )}
    </>
  );
}
