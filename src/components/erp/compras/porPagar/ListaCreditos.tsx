/**
 * ListaCreditos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cada compra con saldo, en el orden en que vence: vencidas, de esta semana y después, con su «Pagar».
 *
 * POR QUÉ EXISTE: Los clientes no encontraban sus créditos activos (dueño, 28-dic-2026): aquí se ven uno por uno, sin entrar a cada proveedor.
 *
 * DEPENDE DE: lib/porPagar.ts, lib/porPagarTextos.ts, CifraTabla
 * USADO EN:   porPagar/PantallaPorPagar.tsx
 * ---------------------------------------------------------------
 */
import { Banknote } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { creditosPorVencer, type GrupoCreditos } from '@/lib/porPagar';
import { textoVence } from '@/lib/porPagarTextos';
import { rutaCuentaProveedor } from '@/lib/routes';
import type { CreditoActivo } from '@/types/porPagar';
import { CifraTabla } from '../../CifraTabla';

const COLUMNAS = 'lg:gap-x-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_7rem_minmax(0,1fr)_7rem_7rem_5.5rem]';

interface ListaCreditosProps {
  creditos: CreditoActivo[];
  nombres: ReadonlyMap<string, string>;
  hoy: string;
  onPagar: (c: CreditoActivo) => void;
}

function Credito({ c, nombre, hoy, onPagar }: { c: CreditoActivo; nombre: string; hoy: string; onPagar: () => void }) {
  const vence = textoVence(c.vence, hoy);
  const tono = vence.vencido ? 'font-medium text-gold-ink' : 'text-muted';
  return (
    <li className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3.5 py-2.5 text-sm', COLUMNAS)}>
      <Link href={rutaCuentaProveedor(c.proveedorId)} className="inline-flex min-h-11 min-w-0 items-center font-semibold text-dark underline-offset-2 hover:underline lg:min-h-0">
        <span className="truncate">{nombre}</span>
      </Link>
      <span className="hidden truncate text-dark lg:block" title={c.numero}>{c.numero}</span>
      <span className="hidden text-xs text-muted lg:block">{fechaConAnio(c.fecha)}</span>
      <span className={cn('hidden text-xs lg:block', tono)}>{vence.texto}</span>
      <span className="hidden text-muted lg:block"><CifraTabla monto={c.total} /></span>
      <span className="font-semibold text-dark"><CifraTabla monto={c.pendiente} /></span>
      <span className="min-w-0 text-xs text-muted lg:hidden">
        <span className="block break-words">{c.numero}{c.pagado > 0 && ` · abonó ${formatCurrency(c.pagado)}`}</span>
        <span className={cn('block', tono)}>{vence.texto}</span>
      </span>
      <button type="button" onClick={onPagar} aria-label={`Pagar ${c.numero} de ${nombre}`}
        className="inline-flex min-h-11 items-center justify-center gap-1.5 justify-self-end rounded-tile bg-fuerte px-3 text-xs font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-8 lg:min-h-0">
        <Banknote size={14} aria-hidden /> Pagar
      </button>
    </li>
  );
}

function Grupo({ g, ...p }: { g: GrupoCreditos } & Omit<ListaCreditosProps, 'creditos'>) {
  return (
    <section aria-label={g.titulo} className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className={cn('flex items-center justify-between gap-3 border-b border-line px-3.5 py-2.5', g.clave === 'vencidos' ? 'bg-gold-soft text-gold-ink' : 'bg-light/70 text-dark')}>
        <h2 className="text-sm font-semibold">{g.titulo} <span className="font-normal opacity-80">· {g.creditos.length}</span></h2>
        <span className="text-sm font-semibold"><CifraTabla monto={g.total} tonoQ={g.clave === 'vencidos' ? 'text-gold-ink' : undefined} /></span>
      </div>
      <div className={cn('hidden gap-x-3 border-b border-line px-3.5 py-2 text-xs font-medium uppercase tracking-wide text-muted lg:grid', COLUMNAS)} aria-hidden>
        <span>Proveedor</span><span>Documento</span><span>Compra</span><span>Vence</span><span className="text-right">Total</span><span className="text-right">Debe</span><span />
      </div>
      <ul className="divide-y divide-line">
        {g.creditos.map((c) => <Credito key={c.id} c={c} nombre={p.nombres.get(c.proveedorId) ?? 'Proveedor'} hoy={p.hoy} onPagar={() => p.onPagar(c)} />)}
      </ul>
    </section>
  );
}

export function ListaCreditos({ creditos, ...p }: ListaCreditosProps) {
  return <div className="flex flex-col gap-3">{creditosPorVencer(creditos, p.hoy).map((g) => <Grupo key={g.clave} g={g} {...p} />)}</div>;
}
