/**
 * Reparto.tsx
 *
 * PROPÓSITO:  Muestra cómo se reparte un total entre varios: en círculo, en
 *             barras o en lista, con el nombre y el monto de cada uno.
 * POR QUÉ EXISTE: «Lo más vendido» y «Dinero disponible» son la misma idea; la
 *             persona elige cómo verla en «Ajustar».
 * DEPENDE DE: components/erp/CifraTabla.tsx, hooks/useFormaWidget.ts
 * USADO EN:   components/erp/panel/BloqueMasVendido.tsx, BloqueDineroPanel.tsx
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import type { FormaWidget } from '@/hooks/useFormaWidget';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';

export interface ParteReparto {
  id: string;
  nombre: string;
  detalle: string;
  monto: number;
}

const COLORES = [
  { trazo: 'stroke-cielo', punto: 'fill-cielo' },
  { trazo: 'stroke-mint', punto: 'fill-mint' },
  { trazo: 'stroke-gold', punto: 'fill-gold' },
  { trazo: 'stroke-cielo/45', punto: 'fill-cielo/45' },
  { trazo: 'stroke-muted-faint', punto: 'fill-muted-faint' },
] as const;
const CIEN = 100;
const colorDe = (i: number) => COLORES[i % COLORES.length] ?? COLORES[0];
const positivo = (n: number) => Math.max(0, n);

function Circulo({ partes, total }: { partes: ParteReparto[]; total: number }) {
  let recorrido = 0;
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={partes.map((p) => `${p.nombre}: ${formatCurrency(p.monto)}`).join('. ')} className="mx-auto size-40 flex-none -rotate-90">
      <circle cx={60} cy={60} r={46} className="fill-none stroke-track stroke-[18]" />
      {partes.map((p, i) => {
        const parte = (positivo(p.monto) / total) * CIEN;
        const inicio = recorrido;
        recorrido += parte;
        if (parte === 0) return null;
        return <circle key={p.id} cx={60} cy={60} r={46} pathLength={CIEN} strokeDasharray={`${parte} ${CIEN - parte}`} strokeDashoffset={-inicio} className={cn('fill-none stroke-[18]', colorDe(i).trazo)} />;
      })}
    </svg>
  );
}

function BarraParte({ parte }: { parte: number }) {
  return (
    <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="mt-1.5 h-2 w-full rounded-full" aria-hidden>
      <rect width={CIEN} height={4} className="fill-track" />
      <rect width={parte} height={4} className="fill-cielo" />
    </svg>
  );
}

export function Reparto({ partes, forma }: { partes: ParteReparto[]; forma: FormaWidget }) {
  const total = partes.reduce((a, p) => a + positivo(p.monto), 0);
  const mayor = Math.max(0, ...partes.map((p) => p.monto));
  const conCirculo = forma === 'circulo' && total > 0;
  return (
    <div className={cn('flex flex-col gap-4', conCirculo && 'sm:flex-row sm:items-center')}>
      {conCirculo && <Circulo partes={partes} total={total} />}
      <ul className="flex min-w-0 flex-1 flex-col divide-y divide-line">
        {partes.map((p, i) => (
          <li key={p.id} className="py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-start gap-2.5">
              {conCirculo && <svg viewBox="0 0 10 10" className="mt-1.5 size-2.5 flex-none" aria-hidden><circle cx={5} cy={5} r={5} className={colorDe(i).punto} /></svg>}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-medium leading-snug text-dark">{p.nombre}</span>
                <span className="block text-xs text-muted">{p.detalle}</span>
              </span>
              <span className="w-28 flex-none text-sm font-semibold text-dark"><CifraTabla monto={p.monto} /></span>
            </div>
            {forma === 'barras' && mayor > 0 && <BarraParte parte={(positivo(p.monto) / mayor) * CIEN} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
