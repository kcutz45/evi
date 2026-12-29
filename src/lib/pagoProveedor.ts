/**
 * pagoProveedor.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras del pago a un proveedor en pasos: validar lo
 *            escrito (monto, cuenta, boleta, reparto), armar el pedido para
 *            pay_supplier y leer si la base pide permiso del Dueño.
 *
 * POR QUÉ EXISTE: La hoja «Pagar a …» valida antes de enviar; la base vuelve a validar todo.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/erpErrores.ts, lib/porPagar.ts,
 *             types/facturas.ts, types/porPagar.ts
 * USADO EN:   hooks/usePagarProveedor.ts, components/erp/compras/porPagar/*
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from './constants';
import { codigoErp, detalleErp } from './erpErrores';
import { formatCurrency, leerMonto } from './formatCurrency';
import { montoTexto, repartirPago, sumaReparto } from './porPagar';
import type { DatosPago } from '@/types/facturas';
import type { DocumentoPorPagar, NuevoPagoProveedor } from '@/types/porPagar';

export interface FormaPagoProveedor {
  monto: string;
  pago: DatosPago;
  /** null = repartir solo, de la que vence antes; si no, monto escrito por factura. */
  reparto: Record<string, string> | null;
}

/** Pago de un solo crédito: ya viene con su saldo. */
export interface CreditoAPagar { id: string; pendiente: number }

// Si paga más que ese crédito, el resto se reparte solo entre los demás.
export const repartoDe = (credito: CreditoAPagar | undefined, monto: string): FormaPagoProveedor['reparto'] =>
  (credito && (leerMonto(monto) ?? 0) <= credito.pendiente ? { [credito.id]: monto } : null);

export function formaInicial(credito?: CreditoAPagar): FormaPagoProveedor {
  const monto = credito ? montoTexto(credito.pendiente) : '';
  return { monto, pago: { cuentaId: '', metodo: 'efectivo', referencia: '' }, reparto: repartoDe(credito, monto) };
}

type Resultado = { ok: true; datos: NuevoPagoProveedor } | { ok: false; error: string };

function leerReparto(reparto: Record<string, string>, docs: DocumentoPorPagar[]) {
  const lineas: { documentoId: string; monto: number }[] = [];
  for (const d of docs) {
    const texto = (reparto[d.id] ?? '').trim();
    if (!texto) continue;
    const monto = leerMonto(texto);
    if (monto === null) return { error: `Revise el monto de la factura ${d.numero ?? 'sin número'}.` };
    if (monto > d.pendiente) return { error: `A la factura ${d.numero ?? 'sin número'} le restan ${formatCurrency(d.pendiente)}.` };
    if (monto > 0) lineas.push({ documentoId: d.id, monto });
  }
  return { lineas };
}

export function validarPagoProveedor(proveedorId: string, f: FormaPagoProveedor, docs: DocumentoPorPagar[], debe: number): Resultado {
  const monto = leerMonto(f.monto);
  if (!monto || monto <= 0) return { ok: false, error: 'Ingrese el monto del pago (solo números).' };
  if (monto > debe) return { ok: false, error: `El pago supera el saldo pendiente (${formatCurrency(debe)}).` };
  if (!f.pago.cuentaId) return { ok: false, error: 'Seleccione la cuenta de origen.' };
  const referencia = f.pago.referencia.trim();
  if (f.pago.metodo !== 'efectivo' && !referencia) return { ok: false, error: 'Ingrese el número de la boleta o del cheque.' };
  let reparto: NuevoPagoProveedor['reparto'] = [];
  if (f.reparto) {
    const r = leerReparto(f.reparto, docs);
    if ('error' in r) return { ok: false, error: r.error ?? 'Revise el reparto.' };
    if (sumaReparto(r.lineas) !== monto) {
      return { ok: false, error: `Lo repartido (${formatCurrency(sumaReparto(r.lineas))}) tiene que dar ${formatCurrency(monto)}.` };
    }
    reparto = r.lineas;
  }
  return {
    ok: true,
    datos: { proveedorId, monto, metodo: f.pago.metodo, cuentaId: f.pago.cuentaId, referencia: referencia || null, reparto },
  };
}

/** Qué falta para pasar del paso `paso` (0 cuánto, 1 de dónde, 2 facturas); null = puede seguir. */
export function faltaEnPaso(paso: number, proveedorId: string, f: FormaPagoProveedor, docs: DocumentoPorPagar[], debe: number): string | null {
  const r = validarPagoProveedor(proveedorId, paso < 2 ? { ...f, reparto: null } : f, docs, debe);
  if (r.ok) return null;
  const monto = leerMonto(f.monto);
  const montoMal = !monto || monto <= 0 || monto > debe;
  if (paso === 0) return montoMal ? r.error : null;
  return r.error;
}

/** El reparto que se va a ver en «Revisar»: el escrito o el automático. */
export function repartoAMostrar(datos: NuevoPagoProveedor, docs: DocumentoPorPagar[]) {
  const lineas = datos.reparto.length > 0 ? datos.reparto : repartirPago(docs, datos.monto);
  return lineas.map((l) => {
    const doc = docs.find((d) => d.id === l.documentoId);
    return { doc, monto: l.monto, completa: doc ? Math.round(doc.pendiente * CENTAVOS) === Math.round(l.monto * CENTAVOS) : false };
  });
}

/** Huella del pago: el mismo pago reintentado usa la misma clave; otro, una nueva. */
export const huellaPago = (p: NuevoPagoProveedor): string =>
  [p.proveedorId, montoTexto(p.monto), p.metodo, p.cuentaId, p.referencia ?? '',
    p.reparto.map((r) => `${r.documentoId}:${montoTexto(r.monto)}`).join(',')].join('|');

const causaDe = (err: unknown) => (err instanceof Error ? err.cause : err);

export const pidePermiso = (err: unknown): boolean => codigoErp(causaDe(err)) === 'NECESITA_PERMISO';

/** La cuenta no alcanza: se ofrece solicitar fondos. */
export const faltanFondos = (err: unknown): boolean => codigoErp(causaDe(err)) === 'SALDO_INSUFICIENTE';

/** true si el Dueño todavía no decide (seguir esperando). */
export const permisoPendiente = (err: unknown): boolean =>
  codigoErp(causaDe(err)) === 'AUTORIZACION_NO_APROBADA' && detalleErp(causaDe(err)) === 'pendiente';

const PERMISO_CAIDO = ['AUTORIZACION_NO_APROBADA', 'AUTORIZACION_INVALIDA', 'AUTORIZACION_NO_COINCIDE', 'AUTORIZACION_INSUFICIENTE'];

/** El permiso ya no sirve (rechazado, vencido o de otro pago): hay que pedir otro. */
export const permisoCaido = (err: unknown): boolean =>
  !permisoPendiente(err) && PERMISO_CAIDO.includes(codigoErp(causaDe(err)) ?? '');
