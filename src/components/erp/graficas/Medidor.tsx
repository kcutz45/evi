/**
 * Medidor.tsx
 *
 * PROPÓSITO:  Medio círculo por segmentos que se llena según un porcentaje.
 * POR QUÉ EXISTE: Dice de un vistazo cuánto se lleva del mes frente al anterior.
 * DEPENDE DE: lib/graficaPanel.ts
 * USADO EN:   components/erp/panel/BloqueVentasMes.tsx
 */
import { trazosMedidor } from '@/lib/graficaPanel';

const SEGMENTOS = 13;
const COMPLETO = 100;
const TRAZOS = trazosMedidor({ cx: 110, cy: 112, radio: 88, segmentos: SEGMENTOS, hueco: 0.025 });

export function Medidor({ porcentaje, texto }: { porcentaje: number | null; texto: string }) {
  const llenos = porcentaje === null ? 0 : Math.round((Math.min(porcentaje, COMPLETO) / COMPLETO) * SEGMENTOS);
  const valor = porcentaje === null ? '—' : `${Math.round(porcentaje)} %`;
  return (
    <svg viewBox="0 0 220 136" role="img" aria-label={`${valor} ${texto}`} className="mx-auto w-full max-w-[17rem]">
      {TRAZOS.map((d, i) => <path key={d} d={d} className={i < llenos ? 'fill-none stroke-cielo stroke-[30]' : 'fill-none stroke-track stroke-[30]'} />)}
      <text x={110} y={108} textAnchor="middle" className="tabular fill-dark text-3xl font-semibold tracking-tight">{valor}</text>
      <text x={110} y={130} textAnchor="middle" className="fill-muted text-xs">{texto}</text>
    </svg>
  );
}
