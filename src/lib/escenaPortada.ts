/**
 * escenaPortada.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Guion de la portada: dónde está cada pieza del dibujo en cada
 *            momento del recorrido (0 comprar, 1 controlar, 2 vender, 3 decidir)
 *            y el cálculo de la barra de avance SVG.
 *
 * POR QUÉ EXISTE: El dueño pidió una portada como su video de referencia: un objeto que
 *            se transforma al bajar. Con el guion en datos, cambiar la animación es
 *            cambiar números, sin tocar el dibujo ni el desplazamiento.
 *
 * DEPENDE DE: nada (funciones puras)
 * USADO EN:   hooks/useEscenaPortada.ts, components/landing/escena/*
 * ---------------------------------------------------------------
 */

export interface Cuadro { t: number; x?: number; y?: number; r?: number; s?: number; alto?: number; o?: number }

export const ULTIMO_PASO = 3;

// Mercadería: cae del cielo, entra a la caja, flota al abrirla y se va con la venta.
const mercaderia = (alturaInicial: number, xCaida: number, giro: number, xAbierta: number): Cuadro[] => [
  { t: 0, x: xCaida, y: alturaInicial, r: giro },
  { t: 0.55, x: 400 + (xAbierta - 400) * 0.45, y: 500, r: giro / 3, s: 0.92 },
  { t: 0.95, x: xAbierta, y: 330, r: 0, s: 1.12 },
  { t: 1.3, x: xAbierta, y: 330, r: 0, s: 1.12 },
  { t: 1.8, x: 400, y: 560, r: 0, s: 0.3 },
  { t: 1.85, x: 400, y: 560, s: 0.3, o: 0 },
];

const conCaja = (abierta: Partial<Cuadro>): Cuadro[] => [
  { t: 0.55 }, { t: 0.95, ...abierta }, { t: 1.3, ...abierta }, { t: 1.8, ...abierta, y: 620 }, { t: 1.85, y: 620, o: 0 },
];

const etiqueta = (desde: number): Cuadro[] => [
  { t: 0.7 + desde, y: 24, o: 0 }, { t: 0.92 + desde, o: 1 }, { t: 1.3, o: 1 }, { t: 1.45, y: -20, o: 0 },
];

const barra = (desde: number): Cuadro[] => [{ t: 2.5 + desde, alto: 0 }, { t: 2.78 + desde, alto: 1 }];

export const GUION = {
  frasco: mercaderia(270, 330, -24, 190),
  caja: mercaderia(110, 470, 18, 330),
  botella: mercaderia(-30, 350, 32, 470),
  lata: mercaderia(-170, 460, -30, 610),
  fondo: conCaja({ y: 60 }),
  frente: conCaja({ y: 110 }),
  solapaIzq: conCaja({ x: -46, y: 92 }),
  solapaDer: conCaja({ x: 46, y: 92 }),
  etiqueta1: etiqueta(0),
  etiqueta2: etiqueta(0.06),
  etiqueta3: etiqueta(0.12),
  terminal: [{ t: 1.35, y: 620 }, { t: 1.8 }, { t: 2.3 }, { t: 2.7, y: 620 }],
  ticket: [{ t: 1.75, y: 380 }, { t: 2.05 }, { t: 2.3 }, { t: 2.62, y: -40, s: 0.6, o: 0 }],
  tablero: [{ t: 2.3, y: 90, s: 0.86, o: 0 }, { t: 2.65, o: 1 }],
  barra1: barra(0), barra2: barra(0.04), barra3: barra(0.08), barra4: barra(0.12), barra5: barra(0.16), barra6: barra(0.2),
  ganancia: [{ t: 2.75, s: 0.5, o: 0 }, { t: 2.95, o: 1 }],
  sombra: [
    { t: 0, s: 0.9, o: 0.2 },
    { t: 0.95, s: 1.05, o: 0.24 },
    { t: 1.8, s: 0.82, o: 0.26 },
    { t: 2.4, s: 1.18, o: 0.16 },
    { t: 3, s: 1.12, o: 0.18 },
  ],
  particulas: [
    { t: 0, y: -26, r: -8, s: 0.92, o: 0.72 },
    { t: 0.95, y: 0, r: 0, s: 1.08, o: 0.9 },
    { t: 1.8, y: -14, r: 10, s: 1.02, o: 0.8 },
    { t: 2.35, y: -32, r: 18, s: 1.14, o: 0.35 },
    { t: 2.7, y: -44, r: 22, s: 1.2, o: 0 },
  ],
} satisfies Record<string, Cuadro[]>;

export type Pieza = keyof typeof GUION;

const limitar = (n: number) => Math.min(1, Math.max(0, n));
const suavizar = (n: number) => n * n * (3 - 2 * n);

const completo = (c: Cuadro) => ({ x: 0, y: 0, r: 0, s: 1, alto: 1, o: 1, ...c });

function cuadroEn(cuadros: Cuadro[], t: number) {
  const siguiente = cuadros.findIndex((c) => c.t > t);
  const hasta = siguiente === -1 ? cuadros.length - 1 : siguiente;
  const b = completo(cuadros[hasta] ?? { t: 0 });
  const a = completo(cuadros[siguiente === -1 ? hasta : Math.max(0, hasta - 1)] ?? { t: 0 });
  const f = suavizar(limitar((t - a.t) / (b.t - a.t || 1)));
  const entre = (k: 'x' | 'y' | 'r' | 's' | 'alto' | 'o') => a[k] + (b[k] - a[k]) * f;
  return { x: entre('x'), y: entre('y'), r: entre('r'), s: entre('s'), alto: entre('alto'), o: entre('o') };
}

// Los atributos SVG de una pieza en el momento t (también sirven para el primer pintado).
export function posar(pieza: Pieza, t: number): { transform: string; opacity: string } {
  const c = cuadroEn(GUION[pieza], t);
  return {
    transform: `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.r.toFixed(1)}) scale(${c.s.toFixed(3)} ${(c.s * c.alto).toFixed(3)})`,
    opacity: c.o.toFixed(2),
  };
}

// Cuánto se ha recorrido una sección pegada: 0 al llegar, ULTIMO_PASO al terminar.
export function momentoDe(arriba: number, alto: number, ventana: number): number {
  return limitar(-arriba / Math.max(1, alto - ventana)) * ULTIMO_PASO;
}

// Ancho de la barra de progreso SVG continua (sin usar el prop style).
export function anchoProgreso(t: number, anchoTotal: number): number {
  return Math.round(limitar(t / ULTIMO_PASO) * anchoTotal * 10) / 10;
}
