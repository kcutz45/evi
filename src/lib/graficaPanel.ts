/**
 * graficaPanel.ts
 *
 * PROPÓSITO:  Cuentas de las gráficas del Panel: escala redonda del eje, texto
 *             corto de los montos y trazos del medidor.
 * POR QUÉ EXISTE: Separa la geometría de los componentes que la pintan.
 * DEPENDE DE: nada
 * USADO EN:   components/erp/graficas/
 */
const PASOS_REDONDOS = [1, 2, 2.5, 5, 10];
const LINEAS_EJE = 4;
const MIL = 1000;
const MILLON = 1_000_000;

// Tope redondo por encima del mayor: 7,450 → 8,000 con líneas cada 2,000.
export function escalaRedonda(mayor: number): { tope: number; marcas: number[] } {
  const bruto = Math.max(mayor, 1) / LINEAS_EJE;
  const base = 10 ** Math.floor(Math.log10(bruto));
  const paso = base * (PASOS_REDONDOS.find((p) => p * base >= bruto) ?? 10);
  return { tope: paso * LINEAS_EJE, marcas: Array.from({ length: LINEAS_EJE + 1 }, (_, i) => paso * i) };
}

const corto = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

export function montoCorto(n: number): string {
  if (n >= MILLON) return `Q${corto.format(n / MILLON)}M`;
  if (n >= MIL) return `Q${corto.format(n / MIL)}k`;
  return `Q${corto.format(n)}`;
}

export interface MedidasMedidor {
  cx: number;
  cy: number;
  radio: number;
  segmentos: number;
  hueco: number;
}

// Un trazo por segmento, de izquierda a derecha sobre media circunferencia.
export function trazosMedidor({ cx, cy, radio, segmentos, hueco }: MedidasMedidor): string[] {
  const paso = Math.PI / segmentos;
  const punto = (angulo: number) => `${(cx - radio * Math.cos(angulo)).toFixed(2)} ${(cy - radio * Math.sin(angulo)).toFixed(2)}`;
  return Array.from({ length: segmentos }, (_, i) => `M ${punto(i * paso + hueco)} A ${radio} ${radio} 0 0 1 ${punto((i + 1) * paso - hueco)}`);
}
