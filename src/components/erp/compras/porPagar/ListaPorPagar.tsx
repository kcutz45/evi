/**
 * ListaPorPagar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista de proveedores con deuda: tarjetas en celular/tablet y
 *            tabla ancha con teclado (↑ ↓, Enter y P) en PC.
 *
 * POR QUÉ EXISTE: Punto 22 de docs/ANTIGRAVITY_TAREAS.md. Mantiene el
 *            orden que devuelve la base (vencidos primero) y respeta
 *            botones >= 44 px y cero scroll horizontal en 375 px.
 *
 * DEPENDE DE: BarraAntiguedad, Button, useFocoConFlechas,
 *             lib/porPagarTextos.ts, lib/routes.ts
 * USADO EN:   components/erp/compras/porPagar/PantallaPorPagar.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { KeyboardEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { useFocoConFlechas } from '@/hooks/useFocoConFlechas';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { nitProveedor, textoDocumentos, textoVence } from '@/lib/porPagarTextos';
import { rutaCuentaProveedor } from '@/lib/routes';
import type { DeudaProveedor } from '@/types/porPagar';
import { CifraTabla } from '../../CifraTabla';
import { BarraAntiguedad } from './BarraAntiguedad';

interface ListaPorPagarProps {
  deudas: DeudaProveedor[];
  hoy: string;
  onAbrir: (id: string) => void;
  onPagar: (d: DeudaProveedor) => void;
}

function TarjetaProveedor({ d, hoy, onPagar }: { d: DeudaProveedor; hoy: string; onPagar: (d: DeudaProveedor) => void }) {
  const vence = textoVence(d.vencePrimero, hoy);
  return (
    <li className="flex flex-col gap-2 rounded-sheet bg-surface p-2.5 shadow-card ring-1 ring-line">
      <Link href={rutaCuentaProveedor(d.id)} className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold leading-snug text-dark">{d.nombre}</p>
            <p className="truncate font-mono text-xs text-muted">{nitProveedor(d.nit)}</p>
          </div>
          <div className="flex-none text-right">
            <p className="tabular whitespace-nowrap text-lg font-semibold tracking-tight text-dark">{formatCurrency(d.debe)}</p>
            {d.vencido > 0 && (
              <span className="tabular mt-0.5 inline-block rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">
                Vencido {formatCurrency(d.vencido)}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <p className={cn('text-xs', vence.vencido ? 'font-medium text-gold-ink' : 'text-muted')}>
            {textoDocumentos(d.documentos)} · {vence.texto}
          </p>
          <BarraAntiguedad deuda={d} />
        </div>
      </Link>
      <div className="flex gap-2 border-t border-line pt-2">
        {/* La tarjeta entera ya es el enlace: este no se repite al lector ni al Tab. */}
        <Link href={rutaCuentaProveedor(d.id)} tabIndex={-1} aria-hidden
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-tile bg-light px-3 text-sm font-medium text-dark ring-1 ring-line hover:bg-track">
          Ver cuenta <ChevronRight size={15} aria-hidden />
        </Link>
        <Button variant="primary" size="md" icon={<Banknote size={16} aria-hidden />} className="flex-1" onClick={() => onPagar(d)}>
          Pagar
        </Button>
      </div>
    </li>
  );
}

function FilaProveedor({ d, hoy, onAbrir, onPagar }: {
  d: DeudaProveedor; hoy: string; onAbrir: (id: string) => void; onPagar: (d: DeudaProveedor) => void;
}) {
  const vence = textoVence(d.vencePrimero, hoy);
  const alTeclear = (e: KeyboardEvent<HTMLTableRowElement>) => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'p' || e.key === 'P')) {
      e.preventDefault();
      e.stopPropagation();
      onPagar(d);
    }
  };
  return (
    <tr onKeyDown={alTeclear} className="border-t border-line transition-colors hover:bg-light/60">
      <td className="px-3.5 py-2">
        <button type="button" onClick={() => onAbrir(d.id)}
          className="group flex w-full flex-col rounded text-left">
          <span className="text-sm font-semibold text-dark group-hover:underline">{d.nombre}</span>
          <span className="font-mono text-xs text-muted">{nitProveedor(d.nit)}</span>
        </button>
      </td>
      <td className="px-3.5 py-2 text-sm font-semibold text-dark"><CifraTabla monto={d.debe} /></td>
      <td className="px-3.5 py-2">
        {d.vencido > 0
          ? <span className="inline-block rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink"><CifraTabla monto={d.vencido} tonoQ="text-gold-ink/80" ancho="min-w-[5rem]" /></span>
          : <span className="text-xs text-muted"><CifraTabla monto={0} ancho="min-w-[5rem]" /></span>}
      </td>
      <td className="px-3.5 py-2">
        <p className={cn('text-xs', vence.vencido ? 'font-medium text-gold-ink' : 'text-muted')}>{vence.texto}</p>
        <p className="text-xs text-muted-soft">{textoDocumentos(d.documentos)}</p>
      </td>
      <td className="px-3.5 py-2"><BarraAntiguedad deuda={d} /></td>
      <td className="px-3.5 py-2 text-right">
        <button type="button" onClick={() => onPagar(d)}
          className="inline-flex h-8 items-center gap-1.5 rounded-tile bg-fuerte px-3 text-xs font-semibold text-fuerte-ink hover:bg-fuerte-soft">
          <Banknote size={14} aria-hidden /> Pagar
        </button>
      </td>
    </tr>
  );
}

export function ListaPorPagar({ deudas, hoy, onAbrir, onPagar }: ListaPorPagarProps) {
  const cuerpoRef = useFocoConFlechas<HTMLTableSectionElement>({ clave: deudas.length });
  return (
    <section className="flex flex-col gap-3" aria-label="Proveedores a los que se les debe">
      <ul className="flex flex-col gap-3 lg:hidden">
        {deudas.map((d) => <TarjetaProveedor key={d.id} d={d} hoy={hoy} onPagar={onPagar} />)}
      </ul>
      <div className="hidden overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line lg:block">
        <table className="w-full text-left">
          <thead className="bg-light/70 text-xs font-medium uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3.5 py-2">Proveedor</th>
              <th className="px-3.5 py-2">Debe</th>
              <th className="px-3.5 py-2">Vencido</th>
              <th className="px-3.5 py-2">Vence</th>
              <th className="px-3.5 py-2">Antigüedad</th>
              <th className="px-3.5 py-2 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody ref={cuerpoRef}>
            {deudas.map((d) => <FilaProveedor key={d.id} d={d} hoy={hoy} onAbrir={onAbrir} onPagar={onPagar} />)}
          </tbody>
        </table>
      </div>
      <p className="hidden text-xs text-muted mouse:block">
        Teclado: ↑ ↓ entre filas · Enter abre la cuenta · P paga al proveedor elegido.
      </p>
    </section>
  );
}
