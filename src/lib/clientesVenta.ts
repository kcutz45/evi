/**
 * clientesVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras para buscar y crear rápido un cliente (con o
 *            sin NIT) desde el punto de venta (/vender, F8).
 *
 * POR QUÉ EXISTE: Valida el NIT de Guatemala (dígitos + verificador K o
 *            CF) y el nombre antes de enviar a Supabase, evitando errores
 *            técnicos del constraint customers_nit_check.
 *
 * DEPENDE DE: types/ventas.ts
 * USADO EN:   services/erp/clienteService.ts,
 *             components/erp/vender/HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import type { ClienteVenta } from '@/types/ventas';

export const PATRON_NIT = /^(CF|[0-9]{1,12}[0-9K])$/;

export const limpiarNitCliente = (nit: string): string =>
  nit.toUpperCase().replace(/[\s/-]/g, '') || 'CF';

// El «Consumidor final» genérico (la venta sin cliente). Un cliente con
// nombre y sin NIT también factura a CF, pero NO es el genérico: se le
// puede fiar y tiene cuenta (38_fiado_clientes.sql).
export const NOMBRE_GENERICO = 'consumidor final';

export const esConsumidorFinal = (c: ClienteVenta | null): boolean =>
  !c || (limpiarNitCliente(c.nit) === 'CF' && c.nombre.trim().toLowerCase() === NOMBRE_GENERICO);

export function etiquetaCliente(c: ClienteVenta | null): string {
  if (!c || esConsumidorFinal(c)) return 'Consumidor final (CF)';
  return limpiarNitCliente(c.nit) === 'CF' ? `${c.nombre} · sin NIT (CF)` : `${c.nombre} · NIT ${c.nit}`;
}

export interface FormaClienteRapido {
  nit: string;
  nombre: string;
  telefono: string;
  // Tipo de precio; '' = Público. Solo lo cambia quien edita precios.
  listaPrecio?: string;
}

const esquemaCliente = z.object({
  // Vacío = CF: el cliente frecuente da su NIT después (se completa en Clientes).
  nit: z.string()
    .transform(limpiarNitCliente)
    .refine((n) => PATRON_NIT.test(n), 'Revise el NIT: solo números y la K final (sin guiones), o déjelo vacío.'),
  nombre: z.string().trim().min(1, 'Ingrese el nombre del cliente.').max(120, 'Utilice un nombre más corto.')
    .refine((n) => n.toLowerCase() !== NOMBRE_GENERICO, 'Ese nombre es el de las ventas sin cliente. Utilice el nombre de la persona.'),
  telefono: z.string().trim().max(30, 'Teléfono demasiado largo.'),
  listaPrecio: z.string().optional(),
});

export type ClienteRapidoValido = z.output<typeof esquemaCliente>;

export function validarClienteRapido(datos: FormaClienteRapido):
  { ok: true; datos: ClienteRapidoValido } | { ok: false; error: string } {
  const r = esquemaCliente.safeParse(datos);
  if (r.success) return { ok: true, datos: r.data };
  return { ok: false, error: r.error.issues[0]?.message ?? 'Revise los datos del cliente.' };
}

// Si lo que escribió el cajero parece NIT (solo dígitos/guiones/K), prellena NIT; si no, Nombre.
export function borradorDesdeBusqueda(texto: string): FormaClienteRapido {
  const t = texto.trim();
  if (!t) return { nit: '', nombre: '', telefono: '' };
  const sinGuion = t.toUpperCase().replace(/[\s/-]/g, '');
  if (/^[0-9]{2,12}[0-9K]?$/.test(sinGuion)) return { nit: sinGuion, nombre: '', telefono: '' };
  return { nit: '', nombre: t, telefono: '' };
}
