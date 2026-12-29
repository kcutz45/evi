/**
 * preciosGuiados.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las tres formas de poner precio (uno solo, por cantidad o
 *            según el cliente): cuál usa hoy una presentación, qué falta
 *            y qué escalas se guardan en cada lista.
 *
 * POR QUÉ EXISTE: En la prueba con el cliente (27-dic-2026) nadie entendió
 *            «Desde (cantidad)» ni «Agregar escala». Aquí se responde una
 *            pregunta y la pantalla pide solo lo necesario.
 *
 * DEPENDE DE: lib/precios.ts, lib/formatCurrency.ts
 * USADO EN:   hooks/usePreciosGuiados.ts, components/erp/precios/guiado/*
 * ---------------------------------------------------------------
 */
import { AVISO_COMA, comaMalPuesta, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { escalasDe } from '@/lib/precios';
import type { Escala, FilaEscala, ListaPrecios, PrecioVigente } from '@/types/precios';

export type FormaPrecio = 'fijo' | 'cantidad' | 'cliente';

export const FORMAS_PRECIO: { valor: FormaPrecio; titulo: string; texto: string }[] = [
  { valor: 'fijo', titulo: 'Un solo precio', texto: 'Todos pagan lo mismo.' },
  { valor: 'cantidad', titulo: 'Menor precio por cantidad', texto: 'Baja el precio al llevar más.' },
  { valor: 'cliente', titulo: 'Según el cliente', texto: 'Público, Mayorista u otro.' },
];

export interface BorradorPrecios {
  forma: FormaPrecio;
  // El que se cobra normalmente (lista principal, desde 1).
  normal: string;
  rebajas: FilaEscala[];
  // Precio normal de cada lista que no es la principal; vacío = paga el precio normal.
  porLista: Record<string, string>;
}

export interface EscalasPorLista { listaId: string; escalas: Escala[] }

const texto = (n: number | undefined) => (n === undefined ? '' : n.toFixed(2));
const desde1 = (escalas: Escala[]) => escalas.find((e) => e.minimo === 1)?.precio;

export function borradorInicial(listas: ListaPrecios[], precios: PrecioVigente[], presId: string): BorradorPrecios {
  const principal = listas.find((l) => l.principal);
  const escalas = principal ? escalasDe(precios, principal.id, presId) : [];
  const otras = listas.filter((l) => !l.principal);
  const rebajas = escalas.filter((e) => e.minimo !== 1)
    .map((e) => ({ clave: `r${e.minimo}`, minimo: String(e.minimo), precio: texto(e.precio) }));
  const conOtras = otras.some((l) => escalasDe(precios, l.id, presId).length > 0);
  return {
    forma: rebajas.length > 0 ? 'cantidad' : conOtras ? 'cliente' : 'fijo',
    normal: texto(desde1(escalas)),
    rebajas,
    porLista: Object.fromEntries(otras.map((l) => [l.id, texto(desde1(escalasDe(precios, l.id, presId)))])),
  };
}

export type ErroresPrecio = Record<string, string>;

function errorPrecio(valor: string): string | null {
  if (comaMalPuesta(valor)) return AVISO_COMA;
  const n = leerMonto(valor);
  return n === null || n <= 0 ? 'Ingrese un precio, por ejemplo 12.50.' : null;
}

function errorRebaja(f: FilaEscala, repetida: boolean, normal: number | null): ErroresPrecio {
  const errores: ErroresPrecio = {};
  const minimo = Number(f.minimo.trim());
  if (!/^\d+(\.\d{1,3})?$/.test(f.minimo.trim()) || minimo <= 1) errores[`${f.clave}_minimo`] = 'Ingrese una cantidad mayor que 1.';
  else if (repetida) errores[`${f.clave}_minimo`] = 'Esa cantidad ya tiene precio.';
  const mal = errorPrecio(f.precio);
  const precio = leerMonto(f.precio);
  if (mal) errores[`${f.clave}_precio`] = mal;
  else if (normal !== null && precio !== null && precio >= normal) errores[`${f.clave}_precio`] = `Debe ser menor que ${formatCurrency(normal)}.`;
  return errores;
}

export function erroresBorrador(b: BorradorPrecios): ErroresPrecio {
  const errores: ErroresPrecio = {};
  const mal = errorPrecio(b.normal);
  if (mal) errores.normal = mal;
  if (b.forma === 'cantidad') {
    if (b.rebajas.length === 0) errores.general = 'Agregue desde qué cantidad baja el precio, o elija «Un solo precio».';
    b.rebajas.forEach((f, i) => {
      const repetida = b.rebajas.slice(0, i).some((x) => Number(x.minimo) === Number(f.minimo));
      Object.assign(errores, errorRebaja(f, repetida, leerMonto(b.normal)));
    });
  }
  if (b.forma === 'cliente') {
    Object.entries(b.porLista).forEach(([id, v]) => {
      const malo = v.trim() ? errorPrecio(v) : null;
      if (malo) errores[id] = malo;
    });
  }
  return errores;
}

const mismas = (a: Escala[], b: Escala[]) =>
  a.length === b.length && a.every((e, i) => e.minimo === b[i]?.minimo && e.precio === b[i]?.precio);

// Cómo queda cada lista con lo elegido. Lo que la forma elegida no muestra se conserva,
// salvo en «Un solo precio», que quita lo demás.
function escalasFinales(b: BorradorPrecios, lista: ListaPrecios, actuales: Escala[]): Escala[] {
  const normal = { minimo: 1, precio: leerMonto(b.normal) ?? 0 };
  if (lista.principal) {
    if (b.forma === 'fijo') return [normal];
    if (b.forma === 'cliente') return [normal, ...actuales.filter((e) => e.minimo !== 1)];
    const rebajas = b.rebajas.map((f) => ({ minimo: Number(f.minimo), precio: leerMonto(f.precio) ?? 0 }));
    return [normal, ...rebajas].sort((x, y) => x.minimo - y.minimo);
  }
  if (b.forma === 'fijo') return [];
  if (b.forma === 'cantidad') return actuales;
  const propio = leerMonto(b.porLista[lista.id] ?? '');
  return propio === null ? [] : [{ minimo: 1, precio: propio }, ...actuales.filter((e) => e.minimo !== 1)];
}

/** Solo las listas que cambian: cada una es un guardado aparte. */
export function cambiosDePrecio(b: BorradorPrecios, listas: ListaPrecios[], precios: PrecioVigente[], presId: string): EscalasPorLista[] {
  return listas
    .map((l) => ({ listaId: l.id, antes: escalasDe(precios, l.id, presId), escalas: escalasFinales(b, l, escalasDe(precios, l.id, presId)) }))
    .filter((c) => !mismas(c.antes, c.escalas))
    .map(({ listaId, escalas }) => ({ listaId, escalas }));
}

/** Lo que se perdería al pasar a «Un solo precio», para decirlo antes de guardar. */
export function seQuitan(b: BorradorPrecios, listas: ListaPrecios[], precios: PrecioVigente[], presId: string): string | null {
  if (b.forma !== 'fijo') return null;
  const quita = listas.flatMap((l) => {
    const hay = escalasDe(precios, l.id, presId);
    if (!l.principal) return hay.length > 0 ? [`el precio ${l.nombre}`] : [];
    return hay.some((e) => e.minimo !== 1) ? ['los precios por cantidad'] : [];
  });
  return quita.length > 0 ? `Al guardar se quitan ${quita.join(' y ')}.` : null;
}

/** «35 × Q0.90 = Q31.50»: la cuenta que hará la venta. */
export function ejemploCobro(cantidad: number, precio: number | null): string | null {
  if (!precio || !(cantidad > 0)) return null;
  return `${cantidad} × ${formatCurrency(precio)} = ${formatCurrency(Math.round(cantidad * precio * 100) / 100)}`;
}
