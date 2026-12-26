/**
 * listaClientes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Filtros de la lista de Clientes (todos, los que deben, los
 *            que tienen algo vencido) y el texto de cada columna.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) Clientes como lista
 *            ordenada: NIT, teléfono, cuánto debe, cuánto está vencido y
 *            su límite. Funciones puras para que la pantalla solo pinte.
 *
 * DEPENDE DE: lib/fiado.ts, lib/formatCurrency.ts, types/clientes.ts
 * USADO EN:   components/erp/clientes/PantallaClientes.tsx, TarjetaCliente.tsx
 * ---------------------------------------------------------------
 */
import { disponible, esSinNit } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { CuentaCliente } from '@/types/clientes';

export type FiltroClientes = 'todos' | 'deben' | 'vencido';

const PASA: Record<FiltroClientes, (c: CuentaCliente) => boolean> = {
  todos: () => true,
  deben: (c) => c.debe > 0,
  vencido: (c) => c.vencido > 0,
};

export const filtrarClientes = (clientes: CuentaCliente[], filtro: FiltroClientes): CuentaCliente[] =>
  clientes.filter(PASA[filtro]);

// «Deben (3)»: cuántos hay en cada filtro, para los botones de arriba.
export function opcionesFiltro(clientes: CuentaCliente[]): { valor: FiltroClientes; texto: string }[] {
  const n = (f: FiltroClientes) => clientes.filter(PASA[f]).length;
  return [
    { valor: 'todos', texto: `Todos (${n('todos')})` },
    { valor: 'deben', texto: `Con saldo pendiente (${n('deben')})` },
    { valor: 'vencido', texto: `Con saldo vencido (${n('vencido')})` },
  ];
}

export interface ColumnasCliente {
  nit: string;
  telefono: string;
  debe: string;
  vencido: string;
  limite: string;
  disponible: string;
}

// Lo que va en cada columna; «—» cuando no aplica, para que la fila no quede con huecos.
export function columnasCliente(c: CuentaCliente): ColumnasCliente {
  const conCredito = !c.bloqueado && c.limite > 0;
  return {
    nit: esSinNit(c.nit) ? 'Sin NIT' : c.nit,
    telefono: c.telefono ?? '—',
    debe: c.debe > 0 ? formatCurrency(c.debe) : 'Al día',
    vencido: c.vencido > 0 ? formatCurrency(c.vencido) : '—',
    limite: c.bloqueado ? 'Bloqueado' : c.limite > 0 ? `${formatCurrency(c.limite)}${c.dias > 0 ? ` · ${c.dias} días` : ''}` : 'Sin crédito',
    disponible: conCredito ? formatCurrency(disponible(c)) : '—',
  };
}
