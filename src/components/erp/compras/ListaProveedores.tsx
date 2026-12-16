/**
 * ListaProveedores.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Proveedores: buscar, ver NIT, crédito y a
 *            quién llamar; crear, editar y archivar.
 *
 * POR QUÉ EXISTE: Fase 3. Toda recepción y toda factura es de un
 *            proveedor; los días de crédito deciden cuándo vence lo que
 *            se le debe. Solo pinta: los datos vienen de
 *            hooks/useProveedores.ts.
 *
 * USADO EN:   app/(erp)/compras/proveedores/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Archive, ArchiveRestore, ArrowLeft, ChevronRight, Pencil, Phone, Plus, Search, Truck, User } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { TEXTO_DOCUMENTO, textoCredito } from '@/lib/proveedores';
import { RUTA_COMPRAS, rutaCuentaProveedor } from '@/lib/routes';
import { sinTildes as normalizar } from '@/lib/catalogo';
import type { Proveedor } from '@/types/compras';
import { EsqueletoLista } from '../EsqueletoLista';
import { VacioErp } from '../VacioErp';
import { enCascada } from '../movimiento';

interface ListaProveedoresProps {
  proveedores: Proveedor[];
  isLoading: boolean;
  error: string | null;
  puedeEditar: boolean;
  onNuevo: () => void;
  onEditar: (p: Proveedor) => void;
  onArchivar: (p: Proveedor) => void;
}

const BOTON = 'grid size-11 place-items-center rounded-tile text-muted hover:bg-light hover:text-dark lg:size-9';

// Iniciales del proveedor ("Distribuidora Prueba" → "DP") para reconocerlo de un vistazo.
const iniciales = (nombre: string) => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const CHIP = 'rounded-full px-2.5 py-1 text-xs font-medium';

function Tarjeta({ p, puedeEditar, onEditar, onArchivar, className }: { p: Proveedor; puedeEditar: boolean; className: string } &
  Pick<ListaProveedoresProps, 'onEditar' | 'onArchivar'>) {
  return (
    <li className={cn('flex flex-col rounded-card ring-1 ring-line', p.archivado ? 'bg-light text-muted' : 'bg-surface', className)}>
      <div className="flex items-start gap-3 p-4">
        <span className="grid size-12 flex-none place-items-center rounded-tile bg-fuerte text-lg font-semibold text-fuerte-ink" aria-hidden>{iniciales(p.nombre) || <Truck size={20} />}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold leading-tight">{p.nombre}</p>
          <p className="text-xs font-normal text-muted">NIT {p.nit}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className={cn(CHIP, p.diasCredito > 0 ? 'bg-gold-soft text-gold-ink' : 'bg-mint-soft text-mint-ink dark:text-mint-dark')}>{textoCredito(p.diasCredito)}</span>
            <span className={cn(CHIP, 'bg-light text-muted')}>{TEXTO_DOCUMENTO[p.documento].nombre}</span>
          </div>
        </div>
        {puedeEditar && (
          <div className="flex flex-none">
            <button type="button" onClick={() => onEditar(p)} aria-label={`Editar ${p.nombre}`} className={BOTON}><Pencil size={16} aria-hidden /></button>
            <button type="button" onClick={() => onArchivar(p)} aria-label={p.archivado ? `Recuperar ${p.nombre}` : `Archivar ${p.nombre}`} className={BOTON}>
              {p.archivado ? <ArchiveRestore size={16} aria-hidden /> : <Archive size={16} aria-hidden />}
            </button>
          </div>
        )}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-4 py-3 text-sm font-medium text-muted">
        {p.contacto ? <span className="inline-flex items-center gap-1.5"><User size={14} aria-hidden />{p.contacto}</span> : <span>Sin contacto</span>}
        {p.telefono && <a href={`tel:${p.telefono}`} className="inline-flex min-h-11 items-center gap-1.5 hover:text-dark lg:min-h-0"><Phone size={14} aria-hidden />{p.telefono}</a>}
        <Link href={rutaCuentaProveedor(p.id)}
          className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-dark hover:underline lg:min-h-0">
          Ver cuenta <ChevronRight size={15} aria-hidden />
        </Link>
      </div>
    </li>
  );
}

function Cuerpo(props: ListaProveedoresProps & { texto: string; archivados: boolean }) {
  if (props.isLoading && props.proveedores.length === 0) return <EsqueletoLista />;
  if (props.error) return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-semibold text-gold-ink">{props.error}</p>;
  const buscado = normalizar(props.texto.trim());
  const lista = props.proveedores.filter((p) => p.archivado === props.archivados &&
    (!buscado || normalizar(`${p.nombre} ${p.nit} ${p.contacto ?? ''}`).includes(buscado)));
  if (lista.length === 0) {
    return (
      <VacioErp
        Icon={props.proveedores.length === 0 ? Truck : Search}
        mensaje={props.proveedores.length === 0 ? 'Todavía no hay proveedores. Agregá al que te surte.' : 'Nada coincide con tu búsqueda.'}
      />
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {lista.map((p, i) => <Tarjeta key={p.id} p={p} puedeEditar={props.puedeEditar} onEditar={props.onEditar} onArchivar={props.onArchivar} className={enCascada(i)} />)}
    </ul>
  );
}

export function ListaProveedores(props: ListaProveedoresProps) {
  const [texto, setTexto] = useState('');
  const [archivados, setArchivados] = useState(false);
  const activos = props.proveedores.filter((p) => !p.archivado).length;
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={RUTA_COMPRAS} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0"><ArrowLeft size={16} aria-hidden /> Compras</Link>
          <h1 className="text-2xl font-semibold tracking-tight">Proveedores <span className="text-base font-medium text-muted">{activos}</span></h1>
        </div>
        {props.puedeEditar && (
          <button type="button" onClick={props.onNuevo} className="inline-flex h-12 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft">
            <Plus size={18} aria-hidden /> Nuevo proveedor
          </button>
        )}
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[14rem] flex-1">
          <Input icon={<Search size={18} aria-hidden />} placeholder="Buscá por nombre, NIT o contacto" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar proveedor" />
        </div>
        <button type="button" aria-pressed={archivados} onClick={() => setArchivados(!archivados)}
          className={cn('h-12 rounded-tile px-4 text-sm font-semibold ring-1', archivados ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
          Archivados
        </button>
      </div>
      <Cuerpo {...props} texto={texto} archivados={archivados} />
    </div>
  );
}
