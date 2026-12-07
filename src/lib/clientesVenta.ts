/**
 * clientesVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras para buscar y crear rápido un cliente con NIT
 *            desde el punto de venta (/vender, F8).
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

const PATRON_NIT = /^(CF|[0-9]{1,12}[0-9K])$/;

export const limpiarNitCliente = (nit: string): string =>
  nit.toUpperCase().replace(/[\s/-]/g, '') || 'CF';

export const esConsumidorFinal = (c: ClienteVenta | null): boolean =>
  !c || limpiarNitCliente(c.nit) === 'CF';

export const etiquetaCliente = (c: ClienteVenta | null): string =>
  esConsumidorFinal(c) || !c ? 'Consumidor final (CF)' : `${c.nombre} · NIT ${c.nit}`;

export interface FormaClienteRapido {
  nit: string;
  nombre: string;
  telefono: string;
}

const esquemaCliente = z.object({
  nit: z.string()
    .transform(limpiarNitCliente)
    .refine((n) => n !== 'CF', 'Para Consumidor final no necesitás crear cliente; escribí un NIT real.')
    .refine((n) => PATRON_NIT.test(n), 'Revisá el NIT: solo números y la K final (sin guiones).'),
  nombre: z.string().trim().min(1, 'Escribí el nombre del cliente.').max(120, 'Usá un nombre más corto.'),
  telefono: z.string().trim().max(30, 'Teléfono demasiado largo.'),
});

export type ClienteRapidoValido = z.output<typeof esquemaCliente>;

export function validarClienteRapido(datos: FormaClienteRapido):
  { ok: true; datos: ClienteRapidoValido } | { ok: false; error: string } {
  const r = esquemaCliente.safeParse(datos);
  if (r.success) return { ok: true, datos: r.data };
  return { ok: false, error: r.error.issues[0]?.message ?? 'Revisá los datos del cliente.' };
}

// Si lo que escribió el cajero parece NIT (solo dígitos/guiones/K), prellena NIT; si no, Nombre.
export function borradorDesdeBusqueda(texto: string): FormaClienteRapido {
  const t = texto.trim();
  if (!t) return { nit: '', nombre: '', telefono: '' };
  const sinGuion = t.toUpperCase().replace(/[\s/-]/g, '');
  if (/^[0-9]{2,12}[0-9K]?$/.test(sinGuion)) return { nit: sinGuion, nombre: '', telefono: '' };
  return { nit: '', nombre: t, telefono: '' };
}
