/**
 * FilaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Fila compacta de un proveedor: en PC muestra tabla densa
 *            (proveedor y NIT, crédito y documento, contacto, acciones)
 *            y en celular dos líneas sin iniciales decorativas.
 *
 * POR QUÉ EXISTE: Ronda 15 (punto 83): las tarjetas grandes con inicial
 *            de 48 px desperdiciaban alto al crecer la lista de
 *            proveedores. Solo pinta.
 *
 * DEPENDE DE: lib/proveedores.ts, lib/routes.ts
 * USADO EN:   components/erp/compras/ListaProveedores.tsx
 * ---------------------------------------------------------------
 */
import { Archive, ArchiveRestore, ChevronRight, Pencil, Phone, User } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { TEXTO_DOCUMENTO, textoCredito } from '@/lib/proveedores';
import { rutaCuentaProveedor, rutaProveedor } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import { CifraTabla } from '../CifraTabla';

// Con «Le debe» cuando quien mira puede ver la deuda.
export const columnasProveedor = (conDeuda: boolean) => (conDeuda
  ? 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_7rem_9.5rem]' : 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.15fr)_minmax(0,1.2fr)_9.5rem]');

interface FilaProveedorProps {
  p: Proveedor;
  // undefined: no puede verla.
  debe?: number;
  puedeEditar: boolean;
  onEditar: (p: Proveedor) => void;
  onArchivar: (p: Proveedor) => void;
  className: string;
}

const ICONO_BTN = 'grid size-11 place-items-center rounded-tile text-muted hover:bg-light hover:text-dark lg:size-8';
const CHIP = 'inline-flex w-fit items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium';

function Acciones({ p, puedeEditar, onEditar, onArchivar }: Omit<FilaProveedorProps, 'className' | 'debe'>) {
  return (
    <div className="flex flex-none items-center justify-end gap-0.5">
      <Link href={rutaProveedor(p.id)} className="inline-flex min-h-11 items-center gap-0.5 rounded-tile px-2 text-xs font-semibold text-dark hover:bg-light lg:h-8 lg:min-h-0">
        Abrir <ChevronRight size={14} aria-hidden />
      </Link>
      {puedeEditar && (
        <>
          <button type="button" onClick={() => onEditar(p)} aria-label={`Editar ${p.nombre}`} className={ICONO_BTN}>
            <Pencil size={15} aria-hidden />
          </button>
          <button type="button" onClick={() => onArchivar(p)} aria-label={p.archivado ? `Recuperar ${p.nombre}` : `Archivar ${p.nombre}`} className={ICONO_BTN}>
            {p.archivado ? <ArchiveRestore size={15} aria-hidden /> : <Archive size={15} aria-hidden />}
          </button>
        </>
      )}
    </div>
  );
}

function Deuda({ p, debe }: { p: Proveedor; debe: number }) {
  if (debe <= 0) return <span className="block text-right text-sm text-muted">—</span>;
  return <Link href={rutaCuentaProveedor(p.id)} className="block text-sm font-semibold text-dark hover:underline"><CifraTabla monto={debe} /></Link>;
}

function FilaPc({ p, debe, credito, ...rest }: Omit<FilaProveedorProps, 'className'> & { credito: string }) {
  return (
    <div className={cn('hidden items-center gap-x-3 lg:grid', columnasProveedor(debe !== undefined))}>
      <div className="min-w-0">
        <Link href={rutaProveedor(p.id)} className="block truncate text-sm font-semibold leading-tight underline-offset-2 hover:underline" title={p.nombre}>{p.nombre}</Link>
        <p className="truncate font-mono text-xs text-muted">NIT {p.nit}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={cn(CHIP, credito)}>{textoCredito(p.diasCredito)}</span>
        <span className={cn(CHIP, 'bg-light text-muted')}>{TEXTO_DOCUMENTO[p.documento].nombre}</span>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
        <span className="inline-flex min-w-0 items-center gap-1 truncate"><User size={13} className="shrink-0" aria-hidden />{p.contacto || 'Sin contacto'}</span>
        {p.telefono && <a href={`tel:${p.telefono}`} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-dark"><Phone size={13} className="shrink-0" aria-hidden />{p.telefono}</a>}
      </div>
      {debe !== undefined && <Deuda p={p} debe={debe} />}
      <Acciones p={p} {...rest} />
    </div>
  );
}

function FilaMovil({ p, debe, credito, ...rest }: Omit<FilaProveedorProps, 'className'> & { credito: string }) {
  return (
    <div className="flex flex-col gap-0.5 lg:hidden">
      <div className="flex items-baseline justify-between gap-2">
        <Link href={rutaProveedor(p.id)} className="inline-flex min-h-11 min-w-0 flex-1 items-center text-sm font-semibold"><span className="truncate">{p.nombre}</span></Link>
        {debe !== undefined && debe > 0
          ? <Link href={rutaCuentaProveedor(p.id)} className="inline-flex min-h-11 flex-none items-center text-sm font-semibold">Saldo pendiente {formatCurrency(debe)}</Link>
          : <span className={cn(CHIP, credito)}>{textoCredito(p.diasCredito)}</span>}
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-muted">NIT {p.nit} · {TEXTO_DOCUMENTO[p.documento].nombre}{p.telefono ? ` · ${p.telefono}` : ''}</p>
        <Acciones p={p} {...rest} />
      </div>
    </div>
  );
}

export function FilaProveedor({ p, debe, puedeEditar, onEditar, onArchivar, className }: FilaProveedorProps) {
  const tono = p.archivado ? 'bg-light/70 text-muted' : 'bg-surface text-dark';
  const credito = p.diasCredito > 0 ? 'bg-gold-soft text-gold-ink' : 'bg-mint-soft text-mint-ink dark:text-mint-dark';
  return (
    <li className={cn('px-3 py-2 transition-colors hover:bg-light/50 lg:px-3.5 lg:py-2', tono, className)}>
      <FilaPc p={p} debe={debe} credito={credito} puedeEditar={puedeEditar} onEditar={onEditar} onArchivar={onArchivar} />
      <FilaMovil p={p} debe={debe} credito={credito} puedeEditar={puedeEditar} onEditar={onEditar} onArchivar={onArchivar} />
    </li>
  );
}
