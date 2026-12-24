/**
 * AsistenteRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla para recibir mercadería, paso a paso: proveedor,
 *            dónde, qué llegó y revisar; con el riel de pasos al lado y
 *            los botones Atrás / Seguir abajo.
 *
 * POR QUÉ EXISTE: Fase 3. Mismo marco que ajustes y mermas para que la
 *            tienda no aprenda dos formas. Solo pinta: el estado vive en
 *            hooks/useRecepcion.ts.
 *
 * USADO EN:   app/(erp)/compras/recibir/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { useProveedores } from '@/hooks/useProveedores';
import type { FormaRecepcion } from '@/hooks/useRecepcion';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { TITULO_PASO_RECEPCION } from '@/lib/recepcion';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { BarraAccionesPaso } from '../../BarraAccionesPaso';
import { CancelarConAviso } from '../../CancelarConAviso';
import { ENTRA_PASO } from '../../movimiento';
import { RielPasos } from '../../RielPasos';
import { PasoProductosRecepcion } from './PasosFinRecepcion';
import { PasoRevisarRecepcion } from './RevisarRecepcion';
import { PasoDondeRecepcion, PasoProveedor } from './PasosInicioRecepcion';

interface AsistenteRecepcionProps {
  datos: DatosInventario;
  forma: FormaRecepcion;
  proveedores: ReturnType<typeof useProveedores>;
  puedeCrearProveedor: boolean;
  // Entregas ya recibidas: para avisar si hoy ya llegó algo del mismo proveedor.
  recientes: Recepcion[];
  onSeguir: () => void;
  // Compra directa: otro título y, al guardar, se sigue con el documento y el pago.
  directa?: boolean;
  // Compra directa: abre la hoja para crear un producto que todavía no existe.
  onProductoNuevo?: () => void;
  // Compra directa: lo que va arriba del paso Proveedor (¿la tengo aquí o va en ruta?).
  antesDelProveedor?: ReactNode;
  // Compra directa: el paso «Documento y pago», lo que se ve arriba al revisar y el texto del botón final.
  pasoPago?: ReactNode;
  resumenPago?: ReactNode;
  textoGuardar?: string;
  enviando?: boolean;
  // Compra directa (Ronda 18): sugerencias del proveedor elegido; Recibir mercadería no las pasa.
  sugerencias?: SugerenciasProveedor;
}

function PasoActual({ forma, datos, proveedores, puedeCrearProveedor, recientes, onProductoNuevo, antesDelProveedor, pasoPago, resumenPago, sugerencias }: Omit<AsistenteRecepcionProps, 'onSeguir'>) {
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  if (forma.actual === 'proveedor') {
    return <>{antesDelProveedor && <div className="mb-6 border-b border-line pb-6">{antesDelProveedor}</div>}<PasoProveedor forma={forma} proveedores={proveedores} puedeCrear={puedeCrearProveedor} /></>;
  }
  if (forma.actual === 'donde') return <PasoDondeRecepcion forma={forma} ubicaciones={datos.ubicaciones} />;
  if (forma.actual === 'productos') return <PasoProductosRecepcion forma={forma} datos={datos} onProductoNuevo={onProductoNuevo} sugerencias={sugerencias} proveedorNombre={proveedor?.nombre} proveedorClave={forma.proveedorId} />;
  if (forma.actual === 'pago') return <>{pasoPago}</>;
  return <>{resumenPago}<PasoRevisarRecepcion forma={forma} datos={datos} recientes={recientes} proveedor={proveedor} sugerencias={sugerencias} /></>;
}


export function AsistenteRecepcion(props: AsistenteRecepcionProps) {
  const { forma } = props;
  const inicio = useRef<HTMLElement>(null);
  // Cada paso nuevo empieza arriba, no donde quedó el anterior.
  useEffect(() => { inicio.current?.scrollIntoView({ block: 'start' }); }, [forma.paso]);
  const ultimo = forma.actual === 'revisar';
  const riel = forma.pasos.map((p) => ({ titulo: TITULO_PASO_RECEPCION[p].nombre, ayuda: TITULO_PASO_RECEPCION[p].ayuda }));
  return (
    <div className="flex flex-col gap-5">
      <header ref={inicio} className="flex scroll-mt-5 items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">Compras</p>
          <h1 className="text-2xl font-semibold tracking-tight">{props.directa ? 'Nueva compra' : 'Recibir mercadería'}</h1>
          {props.directa && <p className="text-sm font-normal text-muted">Registrá lo que compraste, el comprobante y cómo pagaste: todo se guarda junto.</p>}
          {forma.pedido && (
            <p className="mt-1 w-fit rounded-tile bg-primary-soft px-2 py-1 text-sm font-medium text-primary">
              Pedido {forma.pedido.numero}: ya trae lo que falta por llegar. Corregí lo que vino distinto.
            </p>
          )}
        </div>
        <CancelarConAviso href={RUTA_COMPRAS} sucio={forma.lineas.length > 0} />
      </header>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_1fr]">
        <aside className="lg:sticky lg:top-0 lg:self-start">
          <RielPasos pasos={riel} actual={forma.paso} hecho={forma.hecho} onIr={forma.irA} />
        </aside>
        <div className="min-w-0 rounded-card bg-surface px-5 pt-5 ring-1 ring-line md:px-6 md:pt-6">
          <div key={forma.paso} className={ENTRA_PASO}><PasoActual {...props} /></div>
          {forma.marcar && forma.falta && <p role="alert" className="mt-4 rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>}
          <BarraAccionesPaso textoSeguir={ultimo ? (props.textoGuardar ?? 'Guardar recepción') : 'Seguir'} puedeVolver={forma.paso > 0} enviando={forma.enviando || Boolean(props.enviando)}
            onAtras={forma.atras} onSeguir={props.onSeguir} nota={ultimo ? 'Al guardar entra al inventario y no se puede deshacer.' : undefined} />
        </div>
      </div>
    </div>
  );
}
