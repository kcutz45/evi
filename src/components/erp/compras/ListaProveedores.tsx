/**
 * ListaProveedores.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla compacta de Proveedores: buscador, filtro de
 *            archivados y tabla densa (dos líneas en celular).
 *
 * POR QUÉ EXISTE: Ronda 15 (punto 83): antes mostraba tarjetas grandes
 *            con iniciales de 48 px. Ahora aprovecha mejor el ancho y el
 *            alto al crecer la lista de proveedores. Solo pinta.
 *
 * DEPENDE DE: ./FilaProveedor.tsx, lib/catalogo.ts, lib/routes.ts
 * USADO EN:   app/(erp)/compras/proveedores/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, Plus, Search, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { sinTildes as normalizar } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { RUTA_INICIO } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import { EsqueletoLista } from '../EsqueletoLista';
import { VacioErp } from '../VacioErp';
import { enCascada } from '../movimiento';
import { columnasProveedor, FilaProveedor } from './FilaProveedor';
import { PestanasProveedores } from './PestanasProveedores';

interface ListaProveedoresProps {
  proveedores: Proveedor[];
  // Lo que se le debe a cada uno; null si no puede verlo.
  deudas: ReadonlyMap<string, number> | null;
  isLoading: boolean;
  error: string | null;
  puedeEditar: boolean;
  onNuevo: () => void;
  onEditar: (p: Proveedor) => void;
  onArchivar: (p: Proveedor) => void;
}

function Cabecera({ activos, puedeEditar, onNuevo }: { activos: number; puedeEditar: boolean; onNuevo: () => void }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <Link href={RUTA_INICIO} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0">
          <ArrowLeft size={16} aria-hidden /> Dashboard
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          Proveedores <span className="text-base font-medium text-muted">{activos}</span>
        </h1>
      </div>
      {puedeEditar && (
        <button type="button" onClick={onNuevo} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
          <Plus size={18} aria-hidden /> Nuevo proveedor
        </button>
      )}
    </header>
  );
}

function BarraFiltros({ texto, onTexto, archivados, onArchivados }: {
  texto: string; onTexto: (v: string) => void; archivados: boolean; onArchivados: (v: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="min-w-[14rem] flex-1">
        <Input icon={<Search size={18} aria-hidden />} placeholder="Busque por nombre, NIT o contacto" value={texto} onChange={(e) => onTexto(e.target.value)} aria-label="Buscar proveedor" />
      </div>
      <button type="button" aria-pressed={archivados} onClick={() => onArchivados(!archivados)}
        className={cn('min-h-11 rounded-tile px-4 text-sm font-semibold ring-1 lg:h-10 lg:min-h-0', archivados ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
        Archivados
      </button>
    </div>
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
      <VacioErp Icon={props.proveedores.length === 0 ? Truck : Search}
        mensaje={props.proveedores.length === 0 ? 'Todavía no hay proveedores. Agregue el primero.' : 'Nada coincide con su búsqueda.'} />
    );
  }
  return (
    <div className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className={cn('hidden gap-x-3 border-b border-line bg-light/70 px-3.5 py-2 text-xs font-medium uppercase tracking-wide text-muted lg:grid', columnasProveedor(props.deudas !== null))} aria-hidden>
        <span>Proveedor</span><span>Crédito y doc.</span><span>Contacto</span>{props.deudas && <span className="text-right">Le debe</span>}<span />
      </div>
      <ul className="divide-y divide-line">
        {lista.map((p, i) => (
          <FilaProveedor key={p.id} p={p} debe={props.deudas ? props.deudas.get(p.id) ?? 0 : undefined} puedeEditar={props.puedeEditar} onEditar={props.onEditar} onArchivar={props.onArchivar} className={enCascada(i)} />
        ))}
      </ul>
    </div>
  );
}

export function ListaProveedores(props: ListaProveedoresProps) {
  const [texto, setTexto] = useState('');
  const [archivados, setArchivados] = useState(false);
  const activos = props.proveedores.filter((p) => !p.archivado).length;
  return (
    <div className="flex flex-col gap-3.5">
      <Cabecera activos={activos} puedeEditar={props.puedeEditar} onNuevo={props.onNuevo} />
      <PestanasProveedores />
      <BarraFiltros texto={texto} onTexto={setTexto} archivados={archivados} onArchivados={setArchivados} />
      <Cuerpo {...props} texto={texto} archivados={archivados} />
    </div>
  );
}
