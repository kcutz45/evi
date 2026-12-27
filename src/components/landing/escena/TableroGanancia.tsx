/**
 * TableroGanancia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El tablero final de la portada: barras de la semana que crecen y
 *            la ganancia del mes.
 *
 * POR QUÉ EXISTE: Cierra la historia: lo comprado y vendido termina en una cifra clara.
 *            Los montos son de ejemplo.
 *
 * DEPENDE DE: PiezaMovil
 * USADO EN:   components/landing/escena/EscenaPortada.tsx
 * ---------------------------------------------------------------
 */

import { PiezaMovil } from './PiezaMovil';

const BASE = 590;
const BARRAS = [
  { nombre: 'barra1', dia: 'Lun', alto: 118 }, { nombre: 'barra2', dia: 'Mar', alto: 150 }, { nombre: 'barra3', dia: 'Mié', alto: 96 },
  { nombre: 'barra4', dia: 'Jue', alto: 178 }, { nombre: 'barra5', dia: 'Vie', alto: 214 }, { nombre: 'barra6', dia: 'Sáb', alto: 262 },
] as const;

export function TableroGanancia() {
  return (
    <>
      <PiezaMovil nombre="tablero">
        <rect x="90" y="150" width="620" height="530" rx="36" className="fill-white" />
        <text x="134" y="210" className="fill-primary text-[24px] font-medium">Ganancia del mes</text>
        <text x="134" y="270" className="fill-noche text-[54px] font-bold tracking-tight">Q18,420.00</text>
        <path d={`M134 ${BASE} H666`} strokeWidth="2" className="stroke-cielo-claro" />
        {BARRAS.map((b, i) => (
          <g key={b.nombre}>
            <g transform={`translate(${150 + i * 88} ${BASE})`}>
              <PiezaMovil nombre={b.nombre}><rect x="0" y={-b.alto} width="58" height={b.alto} rx="12" className={i === BARRAS.length - 1 ? 'fill-mint' : 'fill-cielo'} /></PiezaMovil>
            </g>
            <text x={179 + i * 88} y={BASE + 40} textAnchor="middle" className="fill-primary text-[22px]">{b.dia}</text>
          </g>
        ))}
      </PiezaMovil>
      <g transform="translate(596 140)">
        <PiezaMovil nombre="ganancia">
          <rect x="-108" y="-36" width="216" height="72" rx="36" className="fill-noche" />
          <text x="0" y="9" textAnchor="middle" className="fill-mint text-[26px] font-semibold">+12% vs. nov.</text>
        </PiezaMovil>
      </g>
    </>
  );
}
