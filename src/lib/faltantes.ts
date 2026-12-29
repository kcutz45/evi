/**
 * faltantes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que no llegó de una compra: los renglones, cuánto vale, en qué se convierte
 *            (menos deuda, saldo a favor, dinero o pérdida) y lo que se manda a la base.
 *
 * POR QUÉ EXISTE: La base calcula el monto que cuenta (61_faltantes_proveedor.sql); aquí se
 *            anticipa el mismo cálculo para que se vea antes de guardar.
 *
 * DEPENDE DE: lib/pedidos.ts, lib/sabores.ts, lib/formatCurrency.ts
 * USADO EN:   hooks/useFaltantes.ts, components/erp/compras/faltantes/*
 * ---------------------------------------------------------------
 */
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { leerNumero } from '@/lib/formatCurrency';
import { pendienteDe } from '@/lib/pedidos';
import { nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { Rubro } from '@/types/erp';
import type { FaltanteResuelto, FormaFaltante } from '@/types/faltantes';
import type { LineaPedido, Pedido } from '@/types/pedidos';
import type { Json } from '@/types/supabaseErp';

export interface LineaFaltante {
  linea: LineaPedido;
  nombre: string;
  presentacion: string;
  // Lo que falta por llegar.
  falta: number;
  cantidad: string;
  porPeso: boolean;
}

// 'despues': el proveedor lo trae en otra entrega. No se guarda nada: sigue en Por recibir.
export type RespuestaFaltante = FormaFaltante | 'despues';

// Primero lo que más se acostumbra en cada rubro (docs/ESTUDIO_FALTANTES_POR_RUBRO.md, paso 2).
const HABITUAL: RespuestaFaltante[] = ['descuento', 'despues', 'dinero', 'perdida'];
export const RESPUESTAS_POR_RUBRO: Record<Rubro, RespuestaFaltante[]> = {
  abarroteria: HABITUAL,
  farmacia: HABITUAL,
  otro: HABITUAL,
  granos: ['descuento', 'dinero', 'despues', 'perdida'],
  calzado: ['despues', 'descuento', 'dinero', 'perdida'],
};

export interface DatosFaltante {
  como: RespuestaFaltante | null;
  cuentaId: string;
  serie: string;
  numero: string;
  motivo: string;
}

export const DATOS_FALTANTE: DatosFaltante = { como: null, cuentaId: '', serie: '', numero: '', motivo: '' };

export const NOMBRE_FORMA: Record<RespuestaFaltante, string> = {
  despues: 'Entrega posterior',
  descuento: 'Descuento en la compra', dinero: 'Reembolso', perdida: 'Pérdida',
};

const centavos = (n: number) => Math.round(n * 100) / 100;

export function lineasFaltantes(pedido: Pedido, porVariante: Map<string, Producto>): LineaFaltante[] {
  return pedido.lineas.filter((l) => pendienteDe(l) > 0).map((linea) => {
    const producto = porVariante.get(linea.variantId);
    const falta = pendienteDe(linea);
    const nombre = producto?.presentaciones.find((x) => x.id === linea.presentacionId)?.nombre ?? 'unidad';
    return {
      linea, falta, cantidad: String(falta), porPeso: producto?.tipo === 'peso',
      nombre: producto ? nombreConSabor(producto, linea.variantId) : 'Producto archivado',
      presentacion: enPlural(falta, nombrePresentable(nombre).toLowerCase()),
    };
  });
}

const cantidadDe = (l: LineaFaltante) => (l.cantidad.trim() === '' ? 0 : leerNumero(l.cantidad) ?? 0);

export function faltaEnCantidad(l: LineaFaltante): string | null {
  if (l.cantidad.trim() === '' || Number(l.cantidad) === 0) return null;
  const n = leerNumero(l.cantidad);
  if (n === null) return 'Ingrese la cantidad solo con números.';
  if (!l.porPeso && !Number.isInteger(n)) return 'Se cuentan enteras.';
  return n > l.falta ? `Solo faltan ${l.falta.toLocaleString('es-GT')}.` : null;
}

export interface MontosFaltante {
  // Al costo, sin IVA: lo que se registra como pérdida.
  costo: number;
  // Con su parte del IVA y del descuento: lo que reconoce el proveedor.
  reconoce: number;
  bajaDeuda: number;
  aFavor: number;
  // Lo máximo que puede devolver en dinero.
  devolvible: number;
}

export function montosFaltante(pedido: Pedido, lineas: LineaFaltante[]): MontosFaltante {
  const factura = pedido.seguimiento?.factura ?? { total: 0, pagado: 0, devuelto: 0 };
  const mercaderia = pedido.lineas.reduce((t, l) => t + centavos(l.cantidad * l.costo), 0);
  const costo = centavos(lineas.reduce((t, l) => t + centavos(cantidadDe(l) * l.linea.costo), 0));
  const reconoce = mercaderia > 0 ? centavos((costo * factura.total) / mercaderia) : 0;
  const bajaDeuda = centavos(Math.min(reconoce, Math.max(0, factura.total - factura.pagado)));
  return { costo, reconoce, bajaDeuda, aFavor: centavos(reconoce - bajaDeuda), devolvible: centavos(factura.pagado - factura.devuelto) };
}

// Por qué no se puede elegir una forma; null = sí se puede.
export function impedimento(como: RespuestaFaltante, m: MontosFaltante): string | null {
  if (como === 'perdida' || como === 'despues') return null;
  if (m.reconoce <= 0) return 'Lo marcado no tiene costo.';
  if (como === 'dinero' && m.reconoce > m.devolvible) return m.devolvible > 0 ? 'Supera lo pagado al proveedor.' : 'Sin pagos registrados.';
  return null;
}

const MOTIVO_CORTO = 5;

export function faltaEnFaltante(lineas: LineaFaltante[], d: DatosFaltante, m: MontosFaltante): string | null {
  if (d.como === 'despues') return null;
  if (lineas.some(faltaEnCantidad)) return 'Revise las cantidades marcadas.';
  if (lineas.every((l) => cantidadDe(l) === 0)) return 'Indique al menos un producto faltante.';
  if (!d.como) return 'Elija qué hizo el proveedor.';
  const no = impedimento(d.como, m);
  if (no) return no;
  if (d.como === 'dinero' && !d.cuentaId) return 'Seleccione la cuenta de destino.';
  return d.motivo.trim().length < MOTIVO_CORTO ? 'Ingrese el motivo.' : null;
}

export function aPayloadFaltante(pedidoId: string, lineas: LineaFaltante[], d: DatosFaltante): Json {
  const nota = d.como === 'descuento' ? { fel_series: d.serie.trim() || null, fel_number: d.numero.trim() || null } : {};
  return {
    order_id: pedidoId, how: d.como, reason: d.motivo.trim(), ...nota,
    ...(d.como === 'dinero' ? { money_account_id: d.cuentaId } : {}),
    lines: lineas.filter((l) => cantidadDe(l) > 0).map((l) => ({ order_line_id: l.linea.id, quantity: cantidadDe(l) })),
  };
}

export const saldoAFavor = (faltantes: FaltanteResuelto[]) => centavos(faltantes.reduce((t, f) => t + f.disponible, 0));
