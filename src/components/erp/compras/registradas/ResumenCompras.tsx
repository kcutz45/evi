/**
 * ResumenCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tres recuadros arriba de Compras registradas: cuánto le debés
 *            a los proveedores, cuánto ya se venció y cuántos papeles
 *            faltan por anotar.
 *
 * POR QUÉ EXISTE: De un vistazo se sabe si hay algo urgente. Lo vencido y
 *            los papeles se pintan en dorado (aviso suave) solo si hay.
 *
 * DEPENDE DE: lib/comprasRegistradas.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
import { CalendarClock, FileWarning, Wallet, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ResumenCompras as Resumen } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';

interface RecuadroProps {
  Icon: LucideIcon;
  titulo: string;
  valor: string;
  ayuda: string;
  alerta: boolean;
}

function Recuadro({ Icon, titulo, valor, ayuda, alerta }: RecuadroProps) {
  return (
    <div className={cn('flex items-start gap-3 rounded-card p-4 ring-1', alerta ? 'bg-gold-soft ring-gold' : 'bg-surface ring-line')}>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-tile', alerta ? 'bg-gold text-carbon' : 'bg-light text-muted')}>
        <Icon size={20} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cn('text-sm font-bold', alerta ? 'text-gold-ink' : 'text-muted')}>{titulo}</p>
        <p className={cn('text-2xl font-black tracking-tight', alerta && 'text-gold-ink')}>{valor}</p>
        <p className={cn('text-xs font-semibold', alerta ? 'text-gold-ink' : 'text-muted')}>{ayuda}</p>
      </div>
    </div>
  );
}

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

export function ResumenCompras({ r }: { r: Resumen }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Recuadro Icon={Wallet} titulo="Le debés a proveedores" valor={formatCurrency(r.debe)} alerta={false}
        ayuda={r.nDebe > 0 ? plural(r.nDebe, 'compra por pagar', 'compras por pagar') : 'Estás al día.'} />
      <Recuadro Icon={CalendarClock} titulo="Ya vencido" valor={formatCurrency(r.vencido)} alerta={r.nVencidas > 0}
        ayuda={r.nVencidas > 0 ? plural(r.nVencidas, 'compra pasó su fecha', 'compras pasaron su fecha') : 'Nada vencido.'} />
      <Recuadro Icon={FileWarning} titulo="Papeles por anotar" valor={String(r.nPapeles)} alerta={r.nPapeles > 0}
        ayuda={r.nPapeles > 0 ? 'Entregas sin registrar o números sin anotar.' : 'Todo anotado.'} />
    </div>
  );
}
