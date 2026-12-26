/**
 * GananciaPresentacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ganancia de una presentación con el precio principal:
 *            en verde si está bien, dorado si es baja o si pierde.
 *
 * POR QUÉ EXISTE: La usan la tabla de precios en PC y sus tarjetas en
 *            el celular; así se lee igual en las dos.
 *
 * DEPENDE DE: lib/fichaCosto.ts, components/ui/Badge.tsx
 * USADO EN:   productos/ficha/TablaPrecios.tsx
 * ---------------------------------------------------------------
 */
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { FilaPresentacion } from '@/lib/fichaCosto';
import { formatCurrency } from '@/lib/formatCurrency';

export function GananciaPresentacion({ f }: { f: FilaPresentacion }) {
  const m = f.margen;
  if (!m) return <span className="text-sm font-medium text-muted">—</span>;
  if (m.estado === 'pierde') return <Badge tone="gold">Pierde {formatCurrency(-m.ganancia)}</Badge>;
  return (
    <span className={cn('tabular text-sm font-semibold', m.estado === 'bajo' ? 'text-gold-ink' : 'text-mint-dark')}>
      {formatCurrency(m.ganancia)} <span className="text-xs font-medium">({m.porcentaje}%)</span>
    </span>
  );
}
