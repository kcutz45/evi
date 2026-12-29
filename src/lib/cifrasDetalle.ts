/**
 * cifrasDetalle.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Arma las cifras de la franja de arriba de cada detalle:
 *            venta (Total · Pagado · Quedó fiado o Vuelto · Descuento)
 *            y producto (Hay · Desde · Con precio · Escalas).
 *
 * POR QUÉ EXISTE: Decidir el tono (a favor, para atender, anulada) es
 *            regla, no dibujo: aquí se prueba sola y el componente solo
 *            pinta (components/erp/FranjaNumeros.tsx).
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/inventario.ts
 * USADO EN:   components/erp/caja/turno/HojaDetalleVenta.tsx,
 *             components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from './constants';
import { formatCurrency } from './formatCurrency';
import { enPresentaciones, llevaExistencia } from './inventario';
import type { DatosTicket80mm } from './ticketImpresion';
import type { FichaProducto } from '@/types/precios';

export type TonoCifra = 'normal' | 'favor' | 'atender' | 'apagado';

export interface CifraFranja {
  texto: string;
  valor: string;
  tono?: TonoCifra;
  // Línea chica debajo (ej. «Bajo el mínimo (2 fardos)»).
  nota?: string;
}

export function cifrasDeVenta(t: DatosTicket80mm): CifraFranja[] {
  // Anulada: las cifras quedan a la vista pero sin color, y se dice por qué.
  if (t.estado === 'anulada') {
    return [
      { texto: 'Total', valor: formatCurrency(t.total), tono: 'apagado', nota: 'Anulada: no cuenta en caja' },
      { texto: 'Pagado', valor: formatCurrency(0), tono: 'apagado', nota: 'Pagos anulados' },
    ];
  }
  // Lo pagado nunca se muestra mayor que el total (el efectivo de más es el vuelto).
  const pagado = Math.min(t.pagos.reduce((s, p) => s + p.monto, 0), t.total);
  const falta = Math.max(Math.round((t.total - pagado) * CENTAVOS) / CENTAVOS, 0);
  const cifras: CifraFranja[] = [
    { texto: 'Total', valor: formatCurrency(t.total) },
    { texto: 'Pagado', valor: formatCurrency(pagado), tono: pagado > 0 ? 'favor' : 'normal' },
  ];
  // Recién vendida trae «fiado». En el historial los pagos ya suman los abonos de después:
  // lo que falta es lo que el cliente todavía debe de esta venta.
  if (t.fiado !== undefined && t.fiado > 0) cifras.push({ texto: 'Quedó a crédito', valor: formatCurrency(t.fiado), tono: 'atender', nota: 'En la cuenta del cliente' });
  else if (t.fiado === undefined && falta > 0) cifras.push({ texto: 'Saldo pendiente', valor: formatCurrency(falta), tono: 'atender', nota: 'Pagado incluye sus abonos' });
  else if (t.vuelto > 0) cifras.push({ texto: 'Vuelto', valor: formatCurrency(t.vuelto) });
  if (t.descuento > 0) cifras.push({ texto: 'Descuento', valor: formatCurrency(t.descuento) });
  return cifras;
}

export function cifraExistencia(ficha: FichaProducto): CifraFranja {
  const p = ficha.producto;
  if (!llevaExistencia(p)) return { texto: 'Existencia', valor: '—', nota: 'No lleva existencia' };
  const total = ficha.existencia.reduce((s, x) => s + x.cantidad, 0);
  const bajo = p.minimo > 0 && total < p.minimo;
  return { texto: 'Existencia', valor: enPresentaciones(total, p), tono: bajo ? 'atender' : 'normal', nota: bajo ? `Bajo el mínimo (${enPresentaciones(p.minimo, p)})` : undefined };
}

export function cifrasDeProducto(ficha: FichaProducto): CifraFranja[] {
  const p = ficha.producto;
  const conPrecio = p.presentaciones.filter((x) => x.precio !== null);
  const desde = conPrecio.length ? Math.min(...conPrecio.map((x) => x.precio ?? 0)) : null;
  const escalas = ficha.precios.filter((x) => x.min_qty > 1).length;
  return [
    cifraExistencia(ficha),
    { texto: 'Precio desde', valor: desde === null ? '—' : formatCurrency(desde), tono: desde === null ? 'atender' : 'normal', nota: desde === null ? 'Sin precio: no se puede vender' : undefined },
    { texto: 'Con precio', valor: `${conPrecio.length} de ${p.presentaciones.length}`, tono: conPrecio.length < p.presentaciones.length ? 'atender' : 'normal' },
    { texto: 'Escalas', valor: String(escalas) },
  ];
}
