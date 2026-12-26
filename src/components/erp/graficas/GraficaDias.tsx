/**
 * GraficaDias.tsx
 *
 * PROPÓSITO:  Ventas por día en barras o en línea, con eje de montos y el detalle
 *             del día señalado.
 * POR QUÉ EXISTE: La gráfica anterior no tenía montos ni días y no se entendía
 *             (dueño, 26-dic-2026). Se recorre con mouse, dedo o flechas.
 * DEPENDE DE: hooks/useAncho.ts, lib/graficaPanel.ts, lib/dates.ts
 * USADO EN:   components/erp/panel/BloqueVentasMes.tsx
 */
'use client';

import { useId, useState, type KeyboardEvent } from 'react';
import { useAncho } from '@/hooks/useAncho';
import { cn } from '@/lib/cn';
import { fechaLarga } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { escalaRedonda, montoCorto } from '@/lib/graficaPanel';

const ALTO = 250;
const AIRE = { arriba: 58, abajo: 24, izquierda: 50 };
const PISO = ALTO - AIRE.abajo;
const BARRA = { proporcion: 0.72, minimo: 4, maximo: 56, radio: 12 };
const ETIQUETA = { ancho: 176, alto: 46, separacion: 10, espacioDia: 24 };

interface Dia { fecha: string; total: number }
interface Punto extends Dia { x: number; y: number }

function Globo({ p, ancho, titulo }: { p: Punto; ancho: number; titulo: string }) {
  const x = Math.min(Math.max(p.x - ETIQUETA.ancho / 2, 0), Math.max(0, ancho - ETIQUETA.ancho));
  const y = Math.max(0, p.y - ETIQUETA.alto - ETIQUETA.separacion);
  return (
    <g className="pointer-events-none">
      <rect x={x} y={y} width={ETIQUETA.ancho} height={ETIQUETA.alto} rx={10} className="fill-fuerte" />
      <text x={x + 12} y={y + 18} className="fill-fuerte-ink text-xs opacity-75">{titulo}</text>
      <text x={x + 12} y={y + 36} className="tabular fill-fuerte-ink text-sm font-semibold">{formatCurrency(p.total)}</text>
      <circle cx={p.x} cy={p.y} r={5} className="fill-primary stroke-surface stroke-[3]" />
    </g>
  );
}

function Barras({ puntos, activo, grosor, trama }: { puntos: Punto[]; activo: number; grosor: number; trama: string }) {
  const rx = Math.min(BARRA.radio, grosor / 2);
  return (
    <>
      {puntos.map((p, i) => {
        const caja = { x: p.x - grosor / 2, width: grosor, rx };
        const alto = PISO - p.y;
        return (
          <g key={p.fecha}>
            <rect {...caja} y={AIRE.arriba} height={PISO - AIRE.arriba} className="fill-track/50" />
            {alto > 0 && <rect {...caja} y={p.y} height={alto} className={i === activo ? 'fill-cielo' : 'fill-cielo/30'} />}
            {alto > 0 && i === activo && <rect {...caja} y={p.y} height={alto} fill={`url(#${trama})`} />}
          </g>
        );
      })}
    </>
  );
}

function Linea({ puntos }: { puntos: Punto[] }) {
  const trazo = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const primero = puntos[0];
  const ultimo = puntos[puntos.length - 1];
  if (!primero || !ultimo) return null;
  return (
    <>
      <path d={`${trazo} L ${ultimo.x} ${PISO} L ${primero.x} ${PISO} Z`} className="fill-cielo/15" />
      <path d={trazo} className="fill-none stroke-cielo stroke-[2.5]" strokeLinejoin="round" strokeLinecap="round" />
    </>
  );
}

function Ejes({ marcas, ancho, altura }: { marcas: number[]; ancho: number; altura: (n: number) => number }) {
  return (
    <>
      {marcas.map((m) => (
        <g key={m}>
          <line x1={AIRE.izquierda} x2={ancho} y1={altura(m)} y2={altura(m)} className="stroke-line" strokeDasharray={m === 0 ? undefined : '4 5'} />
          <text x={0} y={altura(m) + 4} className="tabular fill-muted text-xs">{montoCorto(m)}</text>
        </g>
      ))}
    </>
  );
}

// El número del día (salteado si no cabe) y la zona que responde al mouse o al dedo.
function Toques({ puntos, activo, franja, corto, onElegir }: { puntos: Punto[]; activo: number; franja: number; corto: (f: string) => string; onElegir: (fecha: string) => void }) {
  const cada = Math.max(1, Math.ceil(ETIQUETA.espacioDia / Math.max(1, franja)));
  return (
    <>
      {puntos.map((p, i) => (
        <g key={p.fecha}>
          {i % cada === 0 && <text x={p.x} y={ALTO - 6} textAnchor="middle" className={cn('tabular text-xs', i === activo ? 'fill-dark font-semibold' : 'fill-muted')}>{corto(p.fecha)}</text>}
          <rect x={p.x - franja / 2} y={0} width={franja} height={ALTO} className="fill-transparent" onPointerEnter={() => onElegir(p.fecha)} onPointerDown={() => onElegir(p.fecha)} />
        </g>
      ))}
    </>
  );
}

interface GraficaDiasProps {
  dias: Dia[];
  hoy: string;
  forma: 'barras' | 'linea';
  // Qué se mide, para el lector de pantalla.
  nombre?: string;
  // Texto del eje y del globo; de fábrica, el número del día y la fecha.
  corto?: (fecha: string) => string;
  largo?: (fecha: string) => string;
}

const numeroDia = (fecha: string) => String(Number(fecha.slice(-2)));

export function GraficaDias({ dias, hoy, forma, nombre = 'Ventas por día', corto = numeroDia, largo = fechaLarga }: GraficaDiasProps) {
  const { ref, ancho } = useAncho<HTMLDivElement>();
  const trama = `trama${useId().replace(/:/g, '')}`;
  const [elegida, setElegida] = useState<string | null>(null);
  const { tope, marcas } = escalaRedonda(Math.max(0, ...dias.map((d) => d.total)));
  const franja = (ancho - AIRE.izquierda) / Math.max(1, dias.length);
  const grosor = Math.min(BARRA.maximo, Math.max(BARRA.minimo, franja * BARRA.proporcion));
  const altura = (n: number) => PISO - (Math.max(0, n) / tope) * (PISO - AIRE.arriba);
  const puntos = dias.map((d, i) => ({ ...d, x: AIRE.izquierda + franja * (i + 0.5), y: altura(d.total) }));
  const buscado = dias.findIndex((d) => d.fecha === (elegida ?? hoy));
  const activo = buscado < 0 ? dias.length - 1 : buscado;
  const alTeclear = (e: KeyboardEvent) => {
    const paso = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const siguiente = dias[activo + paso];
    if (paso === 0 || !siguiente) return;
    e.preventDefault();
    setElegida(siguiente.fecha);
  };
  const punto = puntos[activo];
  const lectura = punto ? `${largo(punto.fecha)}: ${formatCurrency(punto.total)}` : 'Sin datos todavía';
  return (
    <div ref={ref} className="min-w-0">
      {ancho > 0 && (
        <svg width={ancho} height={ALTO} role="img" tabIndex={0} onKeyDown={alTeclear} onPointerLeave={() => setElegida(null)}
          aria-label={`${nombre}. ${lectura}. Use las flechas para cambiar.`}
          className="block rounded-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <defs>
            <pattern id={trama} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <rect width="2.5" height="7" className="fill-white/20" />
            </pattern>
          </defs>
          <Ejes marcas={marcas} ancho={ancho} altura={altura} />
          {forma === 'barras' ? <Barras puntos={puntos} activo={activo} grosor={grosor} trama={trama} /> : <Linea puntos={puntos} />}
          <Toques puntos={puntos} activo={activo} franja={franja} corto={corto} onElegir={setElegida} />
          {punto && <Globo p={punto} ancho={ancho} titulo={largo(punto.fecha)} />}
        </svg>
      )}
    </div>
  );
}
