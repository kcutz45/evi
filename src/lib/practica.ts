/**
 * practica.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pasos de la práctica guiada (producto → proveedor → compra →
 *            caja → venta), lo que se escribe en cada uno y sus cuentas.
 *
 * POR QUÉ EXISTE: Se aprende haciendo, pero sin dejar pruebas en los
 *            registros (dueño, 27-dic-2026). Nada de esto llega a la base:
 *            al cerrar la pantalla desaparece.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/ejemplosRubro.ts
 * USADO EN:   hooks/usePractica.ts, components/erp/guia/practica/
 * ---------------------------------------------------------------
 */
import type { Rubro } from '@/types/erp';
import { ejemploProducto } from './ejemplosRubro';
import { leerMonto, leerNumero } from './formatCurrency';

export interface DatosPractica {
  producto: string;
  trae: string;
  costoCaja: string;
  precio: string;
  proveedor: string;
  cajas: string;
  fondo: string;
  vendidas: string;
  recibido: string;
}
export type CampoPractica = keyof DatosPractica;
export type ErroresPractica = Partial<Record<CampoPractica, string>>;

export const PRACTICA_VACIA: DatosPractica = {
  producto: '', trae: '', costoCaja: '', precio: '', proveedor: '', cajas: '', fondo: '', vendidas: '', recibido: '',
};

export const PASOS_PRACTICA = [
  { titulo: 'Registre un producto', ayuda: 'Nombre, costo y precio', ir: '' },
  { titulo: 'Agregue un proveedor', ayuda: 'Empresa que suministra la mercadería', ir: 'Seguir a proveedor' },
  { titulo: 'Registre una compra', ayuda: 'Ingreso al inventario', ir: 'Seguir a la compra' },
  { titulo: 'Abra la caja', ayuda: 'Efectivo inicial', ir: 'Seguir a la caja' },
  { titulo: 'Realice una venta', ayuda: 'Cobro y vuelto', ir: 'Seguir a la venta' },
  { titulo: 'Resultado', ayuda: 'Resultado', ir: 'Cobrar' },
];

// Datos de muestra para quien solo quiere ver cómo funciona.
export function ejemploPractica(rubro: Rubro): DatosPractica {
  const { nombre, marca } = ejemploProducto(rubro, 'presentacion');
  return {
    producto: `${nombre} ${marca}`.trim(), trae: '12', costoCaja: '200', precio: '22', proveedor: 'Distribuidora de ejemplo',
    cajas: '1', fondo: '100', vendidas: '2', recibido: '50',
  };
}

const centavos = (n: number) => Math.round(n * 100) / 100;

export function cuentasPractica(d: DatosPractica) {
  const trae = leerNumero(d.trae) ?? 0;
  const costoCaja = leerMonto(d.costoCaja) ?? 0;
  const costoUnidad = trae > 0 ? costoCaja / trae : 0;
  const precio = leerMonto(d.precio) ?? 0;
  const cajas = leerNumero(d.cajas) ?? 0;
  const vendidas = leerNumero(d.vendidas) ?? 0;
  const entraron = cajas * trae;
  const venta = centavos(precio * vendidas);
  const fondo = leerMonto(d.fondo) ?? 0;
  return {
    trae, costoCaja, costoUnidad, precio, cajas, entraron, fondo, venta,
    compra: centavos(cajas * costoCaja), quedan: entraron - vendidas,
    vuelto: centavos((leerMonto(d.recibido) ?? 0) - venta), enCaja: centavos(fondo + venta),
    gananciaUnidad: centavos(precio - costoUnidad), ganancia: centavos(venta - costoUnidad * vendidas),
  };
}

const entero = (t: string) => Number.isInteger(leerNumero(t) ?? 0.5);

type Revision = (d: DatosPractica) => ErroresPractica;
const REVISIONES: Revision[] = [
  (d) => ({
    ...(d.producto.trim().length < 2 && { producto: 'Ingrese el nombre.' }),
    ...(!entero(d.trae) && { trae: 'Ingrese las unidades de la caja.' }),
    ...(!leerMonto(d.costoCaja) && { costoCaja: 'Ingrese un costo como 200.00.' }),
    ...(!leerMonto(d.precio) && { precio: 'Ingrese un precio como 22.00.' }),
  }),
  (d) => (d.proveedor.trim().length < 2 ? { proveedor: 'Ingrese el nombre.' } : {}),
  (d) => (entero(d.cajas) ? {} : { cajas: 'Ingrese cuántas cajas compró.' }),
  (d) => (leerMonto(d.fondo) === null ? { fondo: 'Ingrese un monto; puede ser 0.' } : {}),
  (d) => {
    const c = cuentasPractica(d);
    if (!entero(d.vendidas)) return { vendidas: 'Ingrese cuántas unidades vende.' };
    if (c.quedan < 0) return { vendidas: `Solo hay ${c.entraron} disponibles.` };
    return c.vuelto < 0 ? { recibido: 'El efectivo no alcanza para el total.' } : {};
  },
];

export function erroresPractica(paso: number, datos: DatosPractica): ErroresPractica {
  return REVISIONES[paso]?.(datos) ?? {};
}
