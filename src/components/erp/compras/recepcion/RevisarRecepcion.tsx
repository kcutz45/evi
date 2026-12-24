/**
 * RevisarRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El último paso de la recepción: a dónde entra (grande, con
 *            su ícono), qué entra con sus unidades, el total y, si algún
 *            costo se ve raro, confirmarlo antes de guardar.
 *
 * POR QUÉ EXISTE: Prueba de errores con Codex: guardar en la ubicación
 *            equivocada, elegir unidad en vez de fardo o un costo con un
 *            cero de más pasaban con un aviso pequeño. Guardar no se
 *            deshace, así que aquí se ve todo eso destacado. Solo pinta.
 *
 * DEPENDE DE: hooks/useRecepcion.ts (tipo), ./PasosFinRecepcion.tsx
 * USADO EN:   components/erp/compras/recepcion/AsistenteRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, Copy, Store, Warehouse } from 'lucide-react';
import type { FormaRecepcion } from '@/hooks/useRecepcion';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { horaDe, recibidasHoy } from '@/lib/repetidos';
import type { Proveedor, Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { AvisoAgotadosRevisar } from '../sugerencias/AvisoAgotadosRevisar';
import { FilaResumen, Total } from './PasosFinRecepcion';

interface RevisarRecepcionProps {
  forma: FormaRecepcion;
  datos: DatosInventario;
  proveedor: Proveedor | undefined;
  recientes: Recepcion[];
  sugerencias?: SugerenciasProveedor;
}

// «Hoy ya recibiste de X: R-000006 a las 10:35 por Q4,400.00». No bloquea.
function YaRecibido({ hoy, proveedor }: { hoy: Recepcion[]; proveedor: string }) {
  return (
    <div role="alert" className="flex gap-2 rounded-tile bg-gold-soft px-3 py-3 text-sm font-medium text-gold-ink ring-1 ring-gold">
      <Copy size={16} className="mt-0.5 flex-none" aria-hidden />
      <div>
        <p className="font-semibold">Hoy ya recibiste de {proveedor}:</p>
        <ul>{hoy.map((r) => <li key={r.id}>{r.numero}{horaDe(r.fecha)} · {r.ubicacion} · {formatCurrency(r.valor)}</li>)}</ul>
        <p className="mt-1 font-normal">Si es la misma entrega, no la guardes otra vez: tocá «Cancelar».</p>
      </div>
    </div>
  );
}

function Destino({ nombre, vendible }: { nombre: string; vendible: boolean }) {
  const Icon = vendible ? Store : Warehouse;
  return (
    <div className="flex items-center gap-3 rounded-tile bg-primary-soft px-4 py-3">
      <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-primary text-white"><Icon size={22} aria-hidden /></span>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-primary">Entra a</p>
        <p className="text-xl font-semibold leading-tight">{nombre}</p>
        <p className="text-xs font-normal text-muted">{vendible ? 'Se puede vender desde ya.' : 'Solo se guarda; para venderlo, después hacés un traslado.'}</p>
      </div>
    </div>
  );
}

// Los avisos de costo y la casilla para decir que están bien: sin ella no se guarda.
function ConfirmarCostos({ forma, avisos }: { forma: FormaRecepcion; avisos: string[] }) {
  return (
    <div className={cn('flex flex-col gap-2 rounded-tile bg-gold-soft px-3 py-3 text-gold-ink ring-1', forma.marcar && !forma.costosOk ? 'ring-2 ring-gold-dark' : 'ring-gold')}>
      <p className="inline-flex items-center gap-2 text-sm font-semibold"><AlertTriangle size={16} aria-hidden /> Revisá estos costos antes de guardar</p>
      <ul className="flex list-disc flex-col gap-1 pl-6 text-sm font-normal">{avisos.map((a) => <li key={a}>{a}</li>)}</ul>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold lg:min-h-0">
        <input type="checkbox" checked={forma.costosOk} onChange={(e) => forma.confirmarCostos(e.target.checked)} className="h-5 w-5 accent-primary" />
        Sí, los revisé y están bien
      </label>
    </div>
  );
}

export function PasoRevisarRecepcion({ forma, datos, proveedor, recientes, sugerencias }: RevisarRecepcionProps) {
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const donde = datos.ubicaciones.find((u) => u.id === forma.ubicacionId);
  const avisos = [...forma.avisos.values()].flat();
  const hoy = recibidasHoy(recientes, forma.proveedorId);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Revisá y guardá</h2>
        <p className="text-sm font-normal text-muted">
          Lo que trajo <b className="text-dark">{proveedor?.nombre}</b>. {forma.pasos.includes('pago') ? 'Se guarda junto con el comprobante y el pago.' : 'La factura o el recibo se registra después.'}
        </p>
      </div>
      {hoy.length > 0 && <YaRecibido hoy={hoy} proveedor={proveedor?.nombre ?? 'este proveedor'} />}
      {donde && <Destino nombre={donde.nombre} vendible={donde.vendible} />}
      <ul className="divide-y divide-line rounded-tile ring-1 ring-line">
        {forma.lineas.map((l) => <FilaResumen key={l.clave} l={l} porId={porId} />)}
      </ul>
      <Total forma={forma} />
      <AvisoAgotadosRevisar sugerencias={sugerencias} />
      {avisos.length > 0 && <ConfirmarCostos forma={forma} avisos={avisos} />}
    </div>
  );
}
