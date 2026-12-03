/**
 * PasosFinRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los dos últimos pasos de la recepción: qué llegó (buscar o
 *            escanear, cuántas y a qué costo) y revisar todo antes de
 *            guardar.
 *
 * POR QUÉ EXISTE: Guardar no se deshace: el resumen dice en palabras
 *            qué entra, a dónde y cuánto vale, con los avisos (costo que
 *            cambió mucho, costo ≥ precio) a la vista.
 *
 * USADO EN:   components/erp/compras/recepcion/AsistenteRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Clock, Gift } from 'lucide-react';
import type { FormaRecepcion } from '@/hooks/useRecepcion';
import { formatCurrency } from '@/lib/formatCurrency';
import { llevaExistencia } from '@/lib/inventario';
import { lotePendiente, presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion, Proveedor } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { FilaRecepcion } from './FilaRecepcion';

interface PasoProps {
  forma: FormaRecepcion;
  datos: DatosInventario;
}

function Total({ forma }: { forma: FormaRecepcion }) {
  const n = forma.lineas.length;
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-tile bg-light px-4 py-3">
      <span className="text-sm font-bold text-muted">{n} producto{n === 1 ? '' : 's'} · {forma.conIva ? 'total con IVA' : 'total'}</span>
      <span className="text-xl font-black">{formatCurrency(forma.total)}</span>
    </div>
  );
}

export function PasoProductosRecepcion({ forma, datos }: PasoProps) {
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-xl font-black tracking-tight">¿Qué llegó?</h2>
        <p className="text-sm font-semibold text-muted">Lo que pagás, como dice el envío: presentación, cuántas y cuánto costó cada una, tal como viene en el papel (con IVA incluido). Ya trae el costo de la última vez. Si te mandaron algo gratis por un producto, tocá «Agregar bonificación». Lo que ya llenaste se cierra como ticket: tocalo para abrirlo.</p>
      </div>
      <BuscadorProducto productos={datos.productos.filter(llevaExistencia)} onElegir={forma.agregar} />
      {forma.lineas.length === 0 ? (
        <p className="rounded-tile bg-light px-4 py-8 text-center text-sm font-bold text-muted">Buscá el primer producto o escaneá su código.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {forma.lineas.map((l) => {
            const producto = porId.get(l.productoId);
            if (!producto) return null;
            return <FilaRecepcion key={l.clave} linea={l} producto={producto} productos={datos.productos}
              falta={forma.marcar ? forma.faltas.get(l.clave) ?? null : null} avisos={forma.avisos.get(l.clave) ?? []}
              abierta={forma.abierta === l.clave} onAbrir={() => forma.abrir(l.clave)} onCerrar={() => forma.abrir(null)}
              onCambiar={(c) => forma.cambiar(l.clave, c)} onQuitar={() => forma.quitar(l.clave)}
              onAgregarBonificacion={(p, pres) => forma.agregarBonificacion(l.clave, p, pres)}
              onCambiarBonificacion={(b, c) => forma.cambiarBonificacion(l.clave, b, c)} onQuitarBonificacion={(b) => forma.quitarBonificacion(l.clave, b)} />;
          })}
        </ul>
      )}
      {forma.lineas.length > 0 && <Total forma={forma} />}
    </div>
  );
}

const PENDIENTE = <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-black text-gold-ink"><Clock size={12} aria-hidden /> Lote pendiente</span>;

// "100 fardo · Coca Jumbo   Q8,800.00" y debajo "+ 2 bandeja · Coca desechable  Bonificación".
function FilaResumen({ l, porId }: { l: LineaRecepcion; porId: Map<string, Producto> }) {
  const p = porId.get(l.productoId);
  return (
    <li className="flex flex-col gap-1 px-4 py-2.5 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 font-bold">{l.cantidad} {p && presentacionDe(l, p)?.nombre.toLowerCase()} · {p?.nombre}{p && lotePendiente(l, p) && PENDIENTE}</span>
        <span className="flex-none font-black">{formatCurrency(subtotalRecepcion(l))}</span>
      </div>
      {l.bonificaciones.map((b) => {
        const pb = porId.get(b.productoId);
        return (
          <div key={b.clave} className="flex items-center justify-between gap-3 pl-4 text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-bold text-muted">
              <Gift size={13} className="flex-none text-mint-dark" aria-hidden /> + {b.cantidad} {pb && presentacionDe(b, pb)?.nombre.toLowerCase()} · {pb?.nombre}{pb && lotePendiente(b, pb) && PENDIENTE}
            </span>
            <span className="flex-none font-black text-mint-dark">Bonificación</span>
          </div>
        );
      })}
    </li>
  );
}

interface PasoRevisarProps extends PasoProps {
  proveedor: Proveedor | undefined;
}

export function PasoRevisarRecepcion({ forma, datos, proveedor }: PasoRevisarProps) {
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const donde = datos.ubicaciones.find((u) => u.id === forma.ubicacionId)?.nombre ?? '';
  const avisos = [...forma.avisos.values()].flat();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-black tracking-tight">Revisá y guardá</h2>
        <p className="text-sm font-semibold text-muted">
          Entra a <b className="text-dark">{donde}</b> lo que trajo <b className="text-dark">{proveedor?.nombre}</b>. La factura o el recibo se registra después.
        </p>
      </div>
      <ul className="divide-y divide-line rounded-tile ring-1 ring-line">
        {forma.lineas.map((l) => <FilaResumen key={l.clave} l={l} porId={porId} />)}
      </ul>
      <Total forma={forma} />
      {avisos.length > 0 && <p className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-bold text-gold-ink">Revisá: {avisos.join(' ')}</p>}
    </div>
  );
}
