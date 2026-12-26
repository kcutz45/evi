/**
 * TablaPrecios.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una sola tabla con cada presentación, su costo, el precio
 *            de cada lista (público, mayorista…) con sus escalas, y la
 *            ganancia con el precio de la lista principal.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ver los precios de
 *            público y mayorista juntos, sin cambiar de pestaña. Para
 *            Al editar, cada precio se cambia en la misma tabla.
 *
 * DEPENDE DE: lib/fichaCosto.ts, lib/precios.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/productos/CostoProducto.tsx
 * ---------------------------------------------------------------
 */
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { Pencil, Settings2, Trash2 } from 'lucide-react';
import { Fragment, useState } from 'react';
import { cn } from '@/lib/cn';
import { sePuedeEliminar, type FilaPresentacion } from '@/lib/fichaCosto';
import { formatCurrency } from '@/lib/formatCurrency';
import { escalasDe } from '@/lib/precios';
import type { Escala, ListaPrecios, PrecioVigente } from '@/types/precios';
import { EditorEscalas } from '../../precios/EditorEscalas';
import { GananciaPresentacion } from './GananciaPresentacion';

interface TablaPreciosProps {
  filas: FilaPresentacion[];
  listas: ListaPrecios[];
  precios: PrecioVigente[];
  base: string;
  // null = solo consulta; si no, cada precio tiene su lápiz.
  onGuardar: ((clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>) | null;
  // null = no se pueden cambiar las presentaciones.
  acciones: { onEditar: (f: FilaPresentacion) => void; onEliminar: (f: FilaPresentacion) => void } | null;
}

type Celda = { listaId: string; presId: string } | null;
interface Interno extends TablaPreciosProps { abierta: Celda; onAbrir: (c: Celda) => void }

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

// El precio de una lista y, si se puede editar, su lápiz.
function CeldaPrecio({ p, lista, f }: { p: Interno; lista: ListaPrecios; f: FilaPresentacion }) {
  const abierta = p.abierta?.listaId === lista.id && p.abierta.presId === f.id;
  return (
    <span className="flex items-start justify-end gap-1.5">
      <Precio escalas={escalasDe(p.precios, lista.id, f.id)} fuerte={lista.principal} />
      {p.onGuardar && (
        <button type="button" onClick={() => p.onAbrir(abierta ? null : { listaId: lista.id, presId: f.id })} aria-expanded={abierta}
          aria-label={`Cambiar precio ${lista.nombre} de ${f.nombre}`}
          className={cn('inline-flex size-11 flex-none items-center justify-center rounded-tile ring-1 ring-line hover:text-dark lg:size-8', abierta ? 'bg-primary-soft text-primary' : 'text-muted')}>
          <Pencil size={14} aria-hidden />
        </button>
      )}
    </span>
  );
}

const BOTON = 'inline-flex size-11 flex-none items-center justify-center rounded-tile text-muted ring-1 ring-line hover:text-dark lg:size-8';

// La unidad base no tiene basurero: no se puede eliminar.
function Acciones({ p, f }: { p: Interno; f: FilaPresentacion }) {
  if (!p.acciones) return null;
  const { onEditar, onEliminar } = p.acciones;
  return (
    <span className="flex justify-end gap-1.5">
      <button type="button" onClick={() => onEditar(f)} aria-label={`Editar ${f.nombre}`} className={BOTON}><Settings2 size={14} aria-hidden /></button>
      {sePuedeEliminar(p.filas, f) && (
        <button type="button" onClick={() => onEliminar(f)} aria-label={`Eliminar ${f.nombre}`} className={BOTON}><Trash2 size={14} aria-hidden /></button>
      )}
    </span>
  );
}

// El editor de escalas de la celda abierta, debajo de su presentación.
function Editor({ p, f }: { p: Interno; f: FilaPresentacion }) {
  const lista = p.listas.find((l) => l.id === p.abierta?.listaId);
  if (!p.onGuardar || !lista || p.abierta?.presId !== f.id) return null;
  const guardar = p.onGuardar;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold">Precio {lista.nombre} · {f.nombre}</p>
      <EditorEscalas presentacion={f.nombre} inicial={escalasDe(p.precios, lista.id, f.id)} principal={lista.principal}
        onGuardar={(clave, e) => guardar(clave, lista.id, f.id, e)} onCerrar={() => p.onAbrir(null)} />
    </div>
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
          {p.acciones && <th scope="col" className={th}><span className="sr-only">Acciones</span></th>}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {p.filas.map((f) => (
          <Fragment key={f.id}>
            <tr>
              <th scope="row" className="px-3 py-2.5 text-left text-sm font-semibold">{nombrePresentable(f.nombre)}</th>
              <td className="tabular whitespace-nowrap px-3 py-2.5 text-sm">{f.factor} {enPlural(f.factor, p.base)}</td>
              <td className="tabular px-3 py-2.5 text-right text-sm">{f.costo > 0 ? formatCurrency(f.costo) : '—'}</td>
              {p.listas.map((l) => <td key={l.id} className="px-3 py-2.5 align-top"><CeldaPrecio p={p} lista={l} f={f} /></td>)}
              <td className="px-3 py-2.5 text-right"><GananciaPresentacion f={f} /></td>
              {p.acciones && <td className="px-3 py-2.5"><Acciones p={p} f={f} /></td>}
            </tr>
            {p.abierta?.presId === f.id && <tr><td colSpan={p.listas.length + (p.acciones ? 5 : 4)} className="px-3 pb-3"><Editor p={p} f={f} /></td></tr>}
          </Fragment>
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
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{nombrePresentable(f.nombre)}<span className="block text-xs font-normal text-muted">Contiene {f.factor} {enPlural(f.factor, p.base)} · costo {f.costo > 0 ? formatCurrency(f.costo) : '—'}</span></p>
            <Acciones p={p} f={f} />
          </div>
          {p.listas.map((l) => (
            <div key={l.id} className="flex items-start justify-between gap-3">
              <span className="text-sm text-muted">{l.nombre}</span>
              <CeldaPrecio p={p} lista={l} f={f} />
            </div>
          ))}
          <Editor p={p} f={f} />
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">Ganancia</span><GananciaPresentacion f={f} /></div>
        </li>
      ))}
    </ul>
  );
}

export function TablaPrecios(props: TablaPreciosProps) {
  const [abierta, setAbierta] = useState<Celda>(null);
  const listas = props.listas.filter((l) => !l.archivada).sort((a, b) => Number(b.principal) - Number(a.principal));
  const p: Interno = { ...props, listas, abierta: props.onGuardar ? abierta : null, onAbrir: setAbierta };
  return (
    <div className="md:overflow-hidden md:rounded-tile md:ring-1 md:ring-line">
      <Tabla {...p} />
      <Tarjetas {...p} />
    </div>
  );
}
