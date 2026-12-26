/**
 * AsistentePedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla para armar un pedido paso a paso: proveedor,
 *            cuándo llega, qué le pedís (con bonificaciones en el mismo
 *            ticket) y revisar; con el riel de pasos al lado y Atrás /
 *            Seguir abajo.
 *
 * POR QUÉ EXISTE: La tienda prefiere el paso a paso (igual que Recibir).
 *            Reusa los pasos de la recepción en modo «pedir» (sin lote,
 *            otros textos). Solo pinta: el estado vive en
 *            hooks/usePedidoNuevo.ts.
 *
 * USADO EN:   app/(erp)/compras/pedidos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import type { useProveedores } from '@/hooks/useProveedores';
import { PASOS_PEDIDO, type FormaPedidoNuevo, type PasoPedido } from '@/hooks/usePedidoNuevo';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { RUTA_PEDIDOS } from '@/lib/routes';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { BarraAccionesPaso } from '../../BarraAccionesPaso';
import { CancelarConAviso } from '../../CancelarConAviso';
import { ENTRA_PASO } from '../../movimiento';
import { RielPasos } from '../../RielPasos';
import { ModoLineasContext } from '../recepcion/modoLineas';
import { PasoProductosRecepcion } from '../recepcion/PasosFinRecepcion';
import { PasoProveedor } from '../recepcion/PasosInicioRecepcion';
import { PasoCuandoPedido, PasoRevisarPedido } from './PasosPedido';

interface AsistentePedidoProps {
  datos: DatosInventario;
  forma: FormaPedidoNuevo;
  proveedores: ReturnType<typeof useProveedores>;
  puedeCrearProveedor: boolean;
  // Pedidos abiertos: avisa si ya hay uno con el mismo proveedor.
  abiertos: Pedido[];
  onSeguir: () => void;
  // Ronda 18: sugerencias del proveedor elegido.
  sugerencias?: SugerenciasProveedor;
}

const TITULO_PASO: Record<PasoPedido, { titulo: string; ayuda: string }> = {
  proveedor: { titulo: '¿A quién le pide?', ayuda: 'El proveedor' },
  cuando: { titulo: '¿Cuándo llega?', ayuda: 'Fecha y nota' },
  productos: { titulo: '¿Qué le pide?', ayuda: 'Cuántas, a cuánto y bonificaciones' },
  revisar: { titulo: 'Revisar y guardar', ayuda: 'Queda por llegar' },
  armar: { titulo: 'Armar', ayuda: 'Proveedor y productos' },
  confirmar: { titulo: 'Confirmar', ayuda: 'Cuándo llega y guardar' },
};
const RIEL = PASOS_PEDIDO.map((p) => TITULO_PASO[p]);

function PasoActual({ forma, datos, proveedores, puedeCrearProveedor, abiertos, sugerencias }: Omit<AsistentePedidoProps, 'onSeguir'>) {
  if (forma.actual === 'proveedor') {
    return <PasoProveedor forma={forma} proveedores={proveedores} puedeCrear={puedeCrearProveedor}
      titulo="¿A quién le pide?" ayuda="El proveedor al que le hace el pedido. La fecha sale de sus días." />;
  }
  if (forma.actual === 'cuando') return <PasoCuandoPedido forma={forma} abiertos={abiertos} />;
  if (forma.actual === 'productos') return <PasoProductosRecepcion forma={forma} datos={datos} sugerencias={sugerencias} proveedorNombre={forma.proveedor?.nombre} proveedorClave={forma.proveedorId} />;
  return <PasoRevisarPedido forma={forma} datos={datos} sugerencias={sugerencias} />;
}

export function AsistentePedido(props: AsistentePedidoProps) {
  const { forma } = props;
  const inicio = useRef<HTMLElement>(null);
  // Cada paso nuevo empieza arriba, no donde quedó el anterior.
  useEffect(() => { inicio.current?.scrollIntoView({ block: 'start' }); }, [forma.paso]);
  const ultimo = forma.actual === 'revisar';
  return (
    <ModoLineasContext.Provider value="pedir">
      <div className="flex flex-col gap-5">
        <header ref={inicio} className="flex scroll-mt-5 items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted">Compras · Pedidos</p>
            <h1 className="text-2xl font-semibold tracking-tight">Nuevo pedido</h1>
          </div>
          <CancelarConAviso href={RUTA_PEDIDOS} sucio={forma.lineas.length > 0 || forma.notas.trim() !== ''} />
        </header>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_1fr]">
          <aside className="lg:sticky lg:top-0 lg:self-start">
            <RielPasos pasos={RIEL} actual={forma.paso} hecho={forma.hecho} onIr={forma.irA} />
          </aside>
          <div className="min-w-0 rounded-sheet bg-surface px-5 pt-5 shadow-card ring-1 ring-line md:px-6 md:pt-6">
            <div key={forma.paso} className={ENTRA_PASO}><PasoActual {...props} /></div>
            {forma.marcar && forma.falta && <p role="alert" className="mt-4 rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>}
            <BarraAccionesPaso textoSeguir={ultimo ? 'Guardar pedido' : 'Seguir'} puedeVolver={forma.paso > 0} enviando={forma.enviando}
              onAtras={forma.atras} onSeguir={props.onSeguir} nota={ultimo ? 'Queda en «Por llegar»; cuando llegue, presione «Recibir».' : undefined} />
          </div>
        </div>
      </div>
    </ModoLineasContext.Provider>
  );
}
