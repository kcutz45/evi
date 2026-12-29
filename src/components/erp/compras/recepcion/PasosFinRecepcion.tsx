/**
 * PasosFinRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El paso «Productos recibidos» de la recepción (buscar o escanear,
 *            cuántas y a qué costo), el total y el renglón de resumen que
 *            usan Revisar (RevisarRecepcion.tsx) y el pedido.
 *
 * POR QUÉ EXISTE: Las mismas piezas sirven para recibir y para pedir
 *            (modoLineas). El resumen dice cuántas unidades entran por
 *            producto: unidad en vez de fardo se nota ahí.
 *
 * USADO EN:   components/erp/compras/recepcion/AsistenteRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { Clock, Gift, PackagePlus } from 'lucide-react';
import type { FormaLineas } from '@/hooks/useRecepcion';
import type { SugerenciasProveedor as SugerenciasProveedorData } from '@/hooks/useSugerenciasProveedor';
import { formatCurrency } from '@/lib/formatCurrency';
import { llevaExistencia } from '@/lib/inventario';
import { lotePendiente, presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import { partesLinea, textoUnidades, totalesPorProducto } from '@/lib/unidadesRecepcion';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { SugerenciasProveedor } from '../sugerencias/SugerenciasProveedor';
import { FilaRecepcion } from './FilaRecepcion';
import { useAlPedir } from './modoLineas';

interface PasoProps {
  forma: FormaLineas;
  datos: DatosInventario;
  // Compra directa: el producto todavía no existe; se crea con su costo (pedido del cliente, 17-dic-2026).
  onProductoNuevo?: () => void;
  // Ronda 18: sugerencias solo en Nueva compra y Nuevo pedido; Recibir mercadería no las pasa.
  sugerencias?: SugerenciasProveedorData;
  proveedorNombre?: string;
  proveedorClave?: string;
}

const AYUDA_RECIBIR = 'Ingrese presentación, cantidad y costo unitario tal como figura en el comprobante (con IVA incluido); ya viene sugerido el último costo. Si incluye producto sin costo, agréguelo con «Agregar bonificación». Presione cualquier línea resumida para volver a editarla.';
const AYUDA_PEDIR = 'Seleccione presentación, cantidad y costo pactado según lista de precios del proveedor (ya viene sugerido el último costo). Si incluye producto sin costo, agréguelo con «Agregar bonificación». Presione cualquier línea resumida para editarla.';

export function Total({ forma }: { forma: FormaLineas }) {
  const n = forma.lineas.length;
  const sinCosto = forma.lineas.filter((l) => !l.costo.trim()).length;
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-tile bg-light px-4 py-3">
      <span className="text-sm font-medium text-muted">
        {n} producto{n === 1 ? '' : 's'} · {forma.conIva ? 'total con IVA' : 'total'}
        {sinCosto > 0 && <span className="font-semibold text-gold-ink"> · falta costo en {sinCosto}</span>}
      </span>
      <span className="tabular whitespace-nowrap text-xl font-semibold">{formatCurrency(forma.total)}</span>
    </div>
  );
}

function ListaLineas({ forma, datos, porId, rotulo }: { forma: FormaLineas; datos: DatosInventario; porId: Map<string, Producto>; rotulo: string | null }) {
  if (forma.lineas.length === 0) {
    return <p className="rounded-tile bg-light px-4 py-8 text-center text-sm font-medium text-muted">Busque el primer producto o escanee su código.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {rotulo && <p className="text-xs font-semibold uppercase tracking-wide text-muted">{rotulo}</p>}
      <ul className="flex flex-col gap-2">
        {forma.lineas.map((l) => {
          const producto = porId.get(l.productoId);
          if (!producto) return null;
          return <FilaRecepcion key={l.clave} linea={l} producto={producto} productos={datos.productos}
            falta={forma.marcar ? forma.faltas.get(l.clave) ?? null : null} avisos={forma.avisos.get(l.clave) ?? []}
            abierta={forma.abierta === l.clave} onAbrir={() => forma.abrir(l.clave)} onCerrar={() => forma.abrir(null)}
            onCambiar={(c) => forma.cambiar(l.clave, c)} onQuitar={() => forma.quitar(l.clave)}
            onAgregarBonificacion={(p, pres, sabor) => forma.agregarBonificacion(l.clave, p, pres, sabor)}
            onCambiarBonificacion={(b, c) => forma.cambiarBonificacion(l.clave, b, c)} onQuitarBonificacion={(b) => forma.quitarBonificacion(l.clave, b)} />;
        })}
      </ul>
    </div>
  );
}

export function PasoProductosRecepcion({ forma, datos, onProductoNuevo, sugerencias, proveedorNombre, proveedorClave }: PasoProps) {
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const pedir = useAlPedir();
  const haySugerencias = Boolean(sugerencias && !sugerencias.error && sugerencias.items.length > 0);
  const rotulo = haySugerencias ? (pedir ? 'En su pedido' : 'En esta compra') : null;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{pedir ? 'Productos del pedido' : 'Productos recibidos'}</h2>
        <p className="text-sm font-normal text-muted">{pedir ? AYUDA_PEDIR : AYUDA_RECIBIR}</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1"><BuscadorProducto productos={datos.productos.filter(llevaExistencia)} onElegir={(p, pres) => forma.agregar(p, pres)} /></div>
        {onProductoNuevo && (
          <button type="button" onClick={onProductoNuevo}
            className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-tile bg-surface px-4 text-sm font-semibold text-dark ring-1 ring-fuerte/25 transition-colors hover:bg-track sm:w-auto">
            <PackagePlus size={18} aria-hidden /> Producto nuevo
          </button>
        )}
      </div>
      <SugerenciasProveedor key={proveedorClave ?? proveedorNombre ?? 'sin-prov'} sugerencias={sugerencias} proveedorNombre={proveedorNombre} />
      <ListaLineas forma={forma} datos={datos} porId={porId} rotulo={rotulo} />
      {forma.lineas.length > 0 && <Total forma={forma} />}
    </div>
  );
}

const PENDIENTE = <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink"><Clock size={12} aria-hidden /> Lote pendiente</span>;

// "100 fardo · Coca Jumbo   Q8,800.00" y debajo "+ 2 bandeja · Coca desechable  Bonificación".
export function FilaResumen({ l, porId }: { l: LineaRecepcion; porId: Map<string, Producto> }) {
  const p = porId.get(l.productoId);
  const pedir = useAlPedir();
  // Unidades por producto, con la bonificación: «Entran 612 unidades».
  const totales = p ? totalesPorProducto(partesLinea(l, p, porId)) : [];
  const unidades = totales.map((t) => `${textoUnidades(t.unidades, t.base)}${totales.length > 1 ? ` de ${t.producto}` : ''}`).join(' · ');
  return (
    <li className="flex flex-col gap-1 px-4 py-2.5 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 font-medium">{l.cantidad} {p && presentacionDe(l, p)?.nombre.toLowerCase()} · {p ? nombreConSabor(p, l.varianteId) : ''}{!pedir && p && lotePendiente(l, p) && PENDIENTE}</span>
        <span className="flex-none font-semibold"><CifraTabla monto={subtotalRecepcion(l)} /></span>
      </div>
      {unidades && <p className="text-xs font-medium text-primary">{pedir ? 'Son' : 'Entran'} {unidades}</p>}
      {l.bonificaciones.map((b) => {
        const pb = porId.get(b.productoId);
        return (
          <div key={b.clave} className="flex items-center justify-between gap-3 pl-4 text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-muted">
              <Gift size={13} className="flex-none text-mint-dark" aria-hidden /> + {b.cantidad} {pb && presentacionDe(b, pb)?.nombre.toLowerCase()} · {pb ? nombreConSabor(pb, b.varianteId) : ''}{!pedir && pb && lotePendiente(b, pb) && PENDIENTE}
            </span>
            <span className="flex-none font-semibold text-mint-dark">Bonificación</span>
          </div>
        );
      })}
    </li>
  );
}
