/**
 * TablaPrecios.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una sola tabla con cada presentación, su costo, el precio
 *            de cada lista (público, mayorista…) con sus escalas, y la
 *            ganancia con el precio de la lista principal.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ver los precios de
 *            público y mayorista juntos, sin cambiar de pestaña. Para
 *            cambiarlos se abre el panel guiado de cada presentación.
 *
 * DEPENDE DE: lib/fichaCosto.ts, lib/precios.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/productos/CostoProducto.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { Pencil, Tag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { sePuedeEliminar, type FilaPresentacion } from '@/lib/fichaCosto';
import { formatCurrency } from '@/lib/formatCurrency';
import { escalasDe } from '@/lib/precios';
import type { Escala, ListaPrecios, PrecioVigente } from '@/types/precios';
import { HojaPrecio } from '../../precios/guiado/HojaPrecio';
import { GananciaPresentacion } from './GananciaPresentacion';

interface TablaPreciosProps {
  filas: FilaPresentacion[];
  listas: ListaPrecios[];
  precios: PrecioVigente[];
  base: string;
  // null = solo consulta; si no, cada presentación tiene «Cambiar precio».
  onGuardar: ((clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>) | null;
  // null = no se pueden cambiar las presentaciones.
  acciones: { onEditar: (f: FilaPresentacion) => void; onEliminar: (f: FilaPresentacion) => void } | null;
}

interface Interno extends TablaPreciosProps { conAcciones: boolean; onPrecio: (f: FilaPresentacion) => void }

// «Q10.00» y debajo «12+ Q9.50» por cada escala.
function Precio({ escalas, fuerte }: { escalas: Escala[]; fuerte?: boolean }) {
  const [primera, ...resto] = escalas;
  if (!primera) return <span className="text-sm text-muted">—</span>;
  return (
    <span className="flex flex-col items-end">
      <span className={cn('tabular text-sm', fuerte && 'font-semibold')}>{primera.minimo > 1 ? `${primera.minimo}+ ` : ''}{formatCurrency(primera.precio)}</span>
      {resto.map((e) => <span key={e.minimo} className="tabular text-xs text-muted">{e.minimo}+ {formatCurrency(e.precio)}</span>)}
    </span>
  );
}

const BOTON = 'inline-flex size-11 flex-none items-center justify-center rounded-tile text-muted ring-1 ring-line hover:text-dark lg:size-9';

// «Cambiar precio» lleva texto: con solo el lápiz no se encontraba. La unidad base no tiene basurero: no se puede eliminar.
function Acciones({ p, f }: { p: Interno; f: FilaPresentacion }) {
  return (
    <span className="flex items-center gap-1.5 md:justify-end">
      {p.onGuardar && (
        <button type="button" onClick={() => p.onPrecio(f)} aria-label={`Cambiar precio de ${f.nombre}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-tile bg-primary-soft px-3 text-sm font-semibold text-primary hover:ring-1 hover:ring-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark md:flex-none lg:min-h-9">
          <Tag size={15} aria-hidden /> {f.precio === null ? 'Poner precio' : 'Cambiar precio'}
        </button>
      )}
      {p.acciones && <button type="button" onClick={() => p.acciones?.onEditar(f)} aria-label={`Editar ${f.nombre}`} title="Editar presentación" className={BOTON}><Pencil size={15} aria-hidden /></button>}
      {p.acciones && sePuedeEliminar(p.filas, f) && (
        <button type="button" onClick={() => p.acciones?.onEliminar(f)} aria-label={`Eliminar ${f.nombre}`} title="Eliminar presentación" className={BOTON}><Trash2 size={15} aria-hidden /></button>
      )}
    </span>
  );
}

function Tabla(p: Interno) {
  const th = 'px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted';
  return (
    <table className="hidden w-full md:table">
      <thead className="bg-light">
        <tr>
          <th scope="col" className={cn(th, 'text-left')}>Presentación</th>
          <th scope="col" className={cn(th, 'text-left')}>Contenido</th>
          <th scope="col" className={cn(th, 'text-right')}>Costo</th>
          {p.listas.map((l) => <th key={l.id} scope="col" className={cn(th, 'text-right')}>{l.nombre}</th>)}
          <th scope="col" className={cn(th, 'text-right')}>Ganancia</th>
          {p.conAcciones && <th scope="col" className={th}><span className="sr-only">Acciones</span></th>}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {p.filas.map((f) => (
            <tr key={f.id}>
              <th scope="row" className="px-3 py-2.5 text-left text-sm font-semibold">{nombrePresentable(f.nombre)}</th>
              <td className="tabular whitespace-nowrap px-3 py-2.5 text-sm">{f.factor} {enPlural(f.factor, p.base)}</td>
              <td className="tabular px-3 py-2.5 text-right text-sm">{f.costo > 0 ? <CifraTabla monto={f.costo} /> : '—'}</td>
              {p.listas.map((l) => <td key={l.id} className="px-3 py-2.5 align-top"><Precio escalas={escalasDe(p.precios, l.id, f.id)} fuerte={l.principal} /></td>)}
              <td className="px-3 py-2.5 text-right"><GananciaPresentacion f={f} /></td>
              {p.conAcciones && <td className="px-3 py-2.5"><Acciones p={p} f={f} /></td>}
            </tr>
        ))}
      </tbody>
    </table>
  );
}

// En el celular: una tarjeta por presentación con un renglón por lista.
function Tarjetas(p: Interno) {
  return (
    <ul className="flex flex-col gap-2 md:hidden">
      {p.filas.map((f) => (
        <li key={f.id} className="flex flex-col gap-1.5 rounded-tile bg-light px-3 py-2.5">
          <p className="text-sm font-semibold">{nombrePresentable(f.nombre)}<span className="block text-xs font-normal text-muted">Contiene {f.factor} {enPlural(f.factor, p.base)} · costo {f.costo > 0 ? formatCurrency(f.costo) : '—'}</span></p>
          {p.listas.map((l) => (
            <div key={l.id} className="flex items-start justify-between gap-3">
              <span className="text-sm text-muted">{l.nombre}</span>
              <Precio escalas={escalasDe(p.precios, l.id, f.id)} fuerte={l.principal} />
            </div>
          ))}
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">Ganancia</span><GananciaPresentacion f={f} /></div>
          {p.conAcciones && <Acciones p={p} f={f} />}
        </li>
      ))}
    </ul>
  );
}

export function TablaPrecios(props: TablaPreciosProps) {
  const [precioDe, setPrecioDe] = useState<FilaPresentacion | null>(null);
  const listas = props.listas.filter((l) => !l.archivada).sort((a, b) => Number(b.principal) - Number(a.principal));
  const p: Interno = { ...props, listas, conAcciones: props.onGuardar !== null || props.acciones !== null, onPrecio: setPrecioDe };
  return (
    <div className="md:overflow-hidden md:rounded-tile md:ring-1 md:ring-line">
      <Tabla {...p} />
      <Tarjetas {...p} />
      {props.onGuardar && precioDe && <HojaPrecio f={precioDe} listas={listas} precios={props.precios} onGuardar={props.onGuardar} onCerrar={() => setPrecioDe(null)} />}
    </div>
  );
}
