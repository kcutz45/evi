/**
 * festivos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los días de asueto de Guatemala de cualquier año, calculados.
 *
 * POR QUÉ EXISTE: El dueño pidió que el calendario muestre los días festivos
 *            y se actualice solo (28-dic-2026). Se calculan en vez de
 *            guardar una lista: no hay que cargarlos cada año ni depender
 *            de otro servicio. No incluye la feria de cada municipio.
 *
 * REGLAS:    Código de Trabajo, art. 127. Solo el 30 de junio se corre a un
 *            lunes (Decreto 19-2018; la Corte dejó fijos el 1 de mayo y el
 *            20 de octubre).
 *
 * DEPENDE DE: lib/calendarioPedidos.ts
 * USADO EN:   lib/calendarioDia.ts
 * ---------------------------------------------------------------
 */
import { diaISO, sumarDias } from '@/lib/calendarioPedidos';

const FIJOS: Record<string, string> = {
  '01-01': 'Año Nuevo',
  '05-01': 'Día del Trabajo',
  '09-15': 'Día de la Independencia',
  '10-20': 'Día de la Revolución',
  '11-01': 'Día de Todos los Santos',
  '12-24': 'Nochebuena, medio día',
  '12-25': 'Navidad',
  '12-31': 'Fin de año, medio día',
};

const MARTES = 2;
const MIERCOLES = 3;
const LUNES_SIGUIENTE = 8;

const dos = (n: number) => String(n).padStart(2, '0');

// Domingo de Resurrección (algoritmo gregoriano de Meeus).
export function domingoDePascua(anio: number): string {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const suma = h + l - 7 * m + 114;
  return `${anio}-${dos(Math.floor(suma / 31))}-${dos((suma % 31) + 1)}`;
}

// Martes y miércoles pasan al lunes anterior; de jueves a domingo, al siguiente.
export function asuetoDelEjercito(anio: number): string {
  const fecha = `${anio}-06-30`;
  const dia = diaISO(fecha);
  if (dia === 1) return fecha;
  return sumarDias(fecha, dia === MARTES || dia === MIERCOLES ? 1 - dia : LUNES_SIGUIENTE - dia);
}

/** El nombre del asueto de ese día, o null si es un día normal. */
export function festivoDe(fecha: string): string | null {
  const fijo = FIJOS[fecha.slice(5)];
  if (fijo) return fijo;
  const anio = Number(fecha.slice(0, 4));
  if (fecha === asuetoDelEjercito(anio)) return 'Día del Ejército';
  const pascua = domingoDePascua(anio);
  if (fecha === sumarDias(pascua, -3)) return 'Jueves Santo';
  if (fecha === sumarDias(pascua, -2)) return 'Viernes Santo';
  if (fecha === sumarDias(pascua, -1)) return 'Sábado de Gloria';
  return null;
}
