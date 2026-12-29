/**
 * HabitosCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cómo compra el cliente este año, en cuatro cifras: última compra (y cada
 *            cuánto viene), promedio, compras y total.
 *
 * POR QUÉ EXISTE: Primero lo que ayuda a atenderlo hoy; antes eran seis tarjetas que
 *            llenaban la pantalla (dueño, 28-dic-2026).
 *
 * DEPENDE DE: ficha/FranjaDatos.tsx, lib/habitosCliente.ts
 * USADO EN:   clientes/ficha/ResumenCliente.tsx
 * ---------------------------------------------------------------
 */
import type { CifraFranja } from '@/lib/cifrasDetalle';
import { fechaCuenta } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { habitosDe } from '@/lib/habitosCliente';
import type { CompraHistorial } from '@/types/historialCompras';
import { FranjaDatos } from '../../ficha/FranjaDatos';

export function HabitosCliente({ compras }: { compras: CompraHistorial[] }) {
  const h = habitosDe(compras);
  // Sin compras suficientes no hay costumbre que mostrar: esa nota no sale.
  const frecuencia = h.cadaDias ? `Compra cada ${h.cadaDias === 1 ? 'día' : `${h.cadaDias} días`}` : undefined;
  const cifras: CifraFranja[] = [
    { texto: 'Última compra', valor: h.ultima ? fechaCuenta(h.ultima) : 'Ninguna', nota: frecuencia },
    { texto: 'Promedio', valor: formatCurrency(h.promedio) },
    { texto: 'Compras del año', valor: String(h.compras), nota: h.diaPreferido ? `Más los ${h.diaPreferido}` : undefined },
    { texto: 'Total del año', valor: formatCurrency(h.total) },
  ];
  return <FranjaDatos cifras={cifras} etiqueta="Cómo compra este año" />;
}
