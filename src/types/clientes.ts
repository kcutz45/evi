/**
 * clientes.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Los datos del módulo Clientes y del fiado: la cuenta de
 *            cada cliente, su estado de cuenta y las autorizaciones que
 *            ve la pantalla Pendientes.
 *
 * POR QUÉ EXISTE: Las pantallas hablan en español y con nombres claros;
 *            lib/fiadoEsquemas.ts traduce lo que manda la base
 *            (38_fiado_clientes.sql) a estos tipos.
 *
 * DEPENDE DE: nada
 * USADO EN:   lib/fiado*.ts, services/erp/fiadoService.ts,
 *             services/erp/autorizacionService.ts, hooks y components/erp/clientes
 * ---------------------------------------------------------------
 */

// Límite, plazo y bloqueo: solo el Dueño los cambia.
export interface CreditoCliente {
  limite: number;
  dias: number;
  bloqueado: boolean;
}

export interface CuentaCliente extends CreditoCliente {
  id: string;
  nombre: string;
  // 'CF' cuando todavía no lo dio.
  nit: string;
  telefono: string | null;
  archivado: boolean;
  debe: number;
  vencido: number;
  vencePrimero: string | null;
}

export interface DatosCliente extends CreditoCliente {
  id: string;
  nombre: string;
  nit: string;
  telefono: string | null;
  direccion: string | null;
  archivado: boolean;
}

export interface VentaPendiente {
  id: string;
  numero: string | null;
  fecha: string | null;
  vence: string | null;
  total: number;
  pagado: number;
  pendiente: number;
}

// Sin permiso de ver la caja, monto y forma llegan vacíos (cierre a ciegas).
export interface Abono {
  id: string;
  fecha: string;
  monto: number | null;
  forma: string | null;
  referencia: string | null;
  estado: string;
  ventas: { numero: string | null; monto: number | null }[];
}

export interface EstadoCuenta {
  veMontos: boolean;
  cliente: DatosCliente;
  pendientes: VentaPendiente[];
  abonos: Abono[];
}

// Lo que se escribe al crear o completar un cliente (todo menos el nombre es opcional).
export interface FormaCliente {
  nombre: string;
  nit: string;
  telefono: string;
  direccion: string;
  // Lista de precios: '' = Público. Sin definir = no se toca (solo la cambia quien edita precios).
  listaPrecio?: string;
}

export type FormaPago = 'efectivo' | 'transferencia' | 'tarjeta' | 'deposito';

export interface NuevoAbono {
  clienteId: string;
  monto: number;
  forma: FormaPago;
  cuentaId: string | null;
  referencia: string | null;
}

export type EstadoAutorizacion = 'pendiente' | 'aprobada' | 'rechazada' | string;

export interface Autorizacion {
  id: string;
  tipo: string;
  estado: EstadoAutorizacion;
  monto: number | null;
  porcentaje: number | null;
  motivo: string | null;
  pedidaEn: string;
  decididaEn: string | null;
  nota: string | null;
  pidio: string;
  mia: boolean;
  cliente: string | null;
  total: number | null;
  /** Solo en fondos: la cuenta que los recibe. */
  cuenta: string | null;
  cuentaId: string | null;
  proveedor: string | null;
}

export interface ListaAutorizaciones {
  puedeDecidir: boolean;
  lista: Autorizacion[];
}
