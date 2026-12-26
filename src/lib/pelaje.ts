/**
 * pelaje.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Trazos de pelo para dibujar a la mascota: contornos con mechones y pelos sueltos.
 *
 * POR QUÉ EXISTE: Un pelaje largo a mano serían cientos de puntos. Sin azar: el servidor y el navegador dibujan lo mismo.
 *
 * DEPENDE DE: nada (funciones puras)
 * USADO EN:   components/auth/mascota/
 * ---------------------------------------------------------------
 */
export interface Ovalo { x: number; y: number; rx: number; ry: number }

const VUELTA = Math.PI * 2;
const f = (n: number) => n.toFixed(1);
// Largo distinto para cada mechón, siempre el mismo para el mismo número (0.55 a 1).
const variar = (i: number) => 0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898));

function punto(o: Ovalo, angulo: number, extra = 0): string {
  return `${f(o.x + Math.cos(angulo) * (o.rx + extra))} ${f(o.y + Math.sin(angulo) * (o.ry + extra))}`;
}

/** Óvalo con el borde de mechones; las puntas caen hacia abajo, como el pelo largo. */
export function contornoPeludo(o: Ovalo, mechones: number, largo: number): string {
  const paso = VUELTA / mechones;
  let d = `M${punto(o, 0)}`;
  for (let i = 0; i < mechones; i++) {
    const a = i * paso;
    const caida = Math.cos(a + paso / 2) >= 0 ? 0.85 : 0.15;
    const alto = largo * variar(i);
    d += ` Q${punto(o, a + paso * 0.3, alto * 0.45)} ${punto(o, a + paso * caida, alto)} Q${punto(o, a + paso * 0.75, alto * 0.3)} ${punto(o, a + paso)}`;
  }
  return `${d} Z`;
}

/** Pelos sueltos dentro del óvalo, de adentro hacia afuera; `desde` deja libre el centro. */
export function pelosSueltos(o: Ovalo, anillos: number, porAnillo: number, largo: number, desde = 1): string {
  const trazos: string[] = [];
  for (let k = desde; k <= anillos; k++) {
    const escala = (k / (anillos + 0.6)) * 0.98;
    const anillo = { ...o, rx: o.rx * escala, ry: o.ry * escala };
    for (let i = 0; i < porAnillo; i++) {
      const a = ((i + (k % 2) / 2) / porAnillo) * VUELTA;
      trazos.push(`M${punto(anillo, a)} L${punto(anillo, a + Math.sign(Math.cos(a)) * 0.05, largo * variar(i + k * 31))}`);
    }
  }
  return trazos.join(' ');
}
