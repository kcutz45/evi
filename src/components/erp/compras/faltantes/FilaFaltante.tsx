/**
 * FilaFaltante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un faltante resuelto en la cuenta del proveedor: qué se acordó, su nota de crédito y sus acciones.
 *
 * POR QUÉ EXISTE: La lista creció con las notas pendientes (64_nota_credito_pendiente.sql).
 *
 * DEPENDE DE: lib/faltantes.ts, lib/notasCredito.ts
 * USADO EN:   components/erp/compras/faltantes/FaltantesProveedor.tsx
 * ---------------------------------------------------------------
 */
import { FileText, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { fechaConAnio, hoyGT } from '@/lib/dates';
import { NOMBRE_FORMA } from '@/lib/faltantes';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoPlazo } from '@/lib/notasCredito';
import type { FaltanteResuelto, NotaPendiente } from '@/types/faltantes';
import { CifraTabla } from '../../CifraTabla';

interface FilaFaltanteProps {
  r: FaltanteResuelto;
  // La nota que falta; sin ella no se menciona.
  nota?: NotaPendiente;
  onDeshacer?: () => void;
  onNota?: () => void;
}

const BOTON = 'min-h-11 px-3.5 lg:h-10 lg:min-h-0';

function TextoNota({ nota }: { nota: NotaPendiente }) {
  const hoy = hoyGT();
  if (nota.noLaDara) return <p className="text-xs text-muted">Sin nota de crédito del proveedor</p>;
  return <p className={cn('tabular text-xs font-medium', nota.limite < hoy ? 'text-gold-ink' : 'text-dark')}>Nota de crédito pendiente · {textoPlazo(nota, hoy)}</p>;
}

export function FilaFaltante({ r, nota, onDeshacer, onNota }: FilaFaltanteProps) {
  const detalle = [r.nota && `Nota ${r.nota}`, r.cuenta, r.resolvio, r.motivo].filter(Boolean).join(' · ');
  const deshace = onDeshacer && r.sePuedeDeshacer;
  return (
    <li className="flex items-start justify-between gap-3 border-t border-line pt-2.5 first:border-t-0 first:pt-0">
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-semibold text-dark', r.anulado && 'text-muted line-through')}>{r.pedido} · {NOMBRE_FORMA[r.como]}</p>
        <p className="break-words text-xs text-muted">{fechaConAnio(r.fecha)} · {detalle}</p>
        {r.anulado && <p className="text-xs font-medium text-gold-ink">Deshecho</p>}
        {r.disponible > 0 && <p className="text-xs font-medium text-mint-dark">Disponible {formatCurrency(r.disponible)}</p>}
        {nota && <TextoNota nota={nota} />}
        {(deshace || (nota && onNota)) && (
          <div className="mt-2 flex flex-wrap gap-2">
            {nota && onNota && <Button variant="soft" size="md" className={BOTON} icon={<FileText size={14} aria-hidden />} onClick={onNota}>Registrar nota</Button>}
            {deshace && <Button variant="soft" size="md" className={BOTON} icon={<Undo2 size={14} aria-hidden />} onClick={onDeshacer}>Deshacer</Button>}
          </div>
        )}
      </div>
      <div className={cn('flex-none text-sm font-semibold text-dark', r.anulado && 'text-muted line-through')}><CifraTabla monto={r.monto} /></div>
    </li>
  );
}
