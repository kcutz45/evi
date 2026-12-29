/**
 * proveedores.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del formulario de proveedor: NIT válido (o CF),
 *            nombre, teléfono, días de crédito y días de pedido; y pasar de la fila de
 *            la base al proveedor de la pantalla.
 *
 * POR QUÉ EXISTE: La base rechaza un NIT con guion o días fuera de
 *            0-180 con un error técnico. Aquí se limpia lo que se puede
 *            ("1234567-8" → "12345678") y se explica lo que falta.
 *
 * DEPENDE DE: lib/constants.ts, types/compras.ts
 * USADO EN:   services/erp/compraService.ts, hooks/useProveedores.ts,
 *             components/erp/compras/HojaProveedor.tsx
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { PEDIDO_VACIO } from '@/lib/calendarioPedidos';
import {
  ANULAN_COMPRAS, EDITAN_PROVEEDORES, PIDEN_COMPRAS, FACTURAN_COMPRAS, MAX_CADA_SEMANAS, MAX_DIAS_CREDITO, MAX_DIAS_ENTREGA, RECIBEN_COMPRAS,
} from '@/lib/constants';
import type { FormaProveedorDatos, Proveedor, SupplierRow } from '@/types/compras';

export const FORMA_PROVEEDOR_VACIA: FormaProveedorDatos = {
  nit: '', nombre: '', telefono: '', contacto: '', diasCredito: '0', documento: 'general', pedido: PEDIDO_VACIO,
};

// Mismo patrón que suppliers.nit: CF o dígitos con verificador (número o K).
const NIT = /^(CF|[0-9]{1,12}[0-9K])$/;

export const limpiarNit = (nit: string) => nit.toUpperCase().replace(/[\s/-]/g, '') || 'CF';

// Otro proveedor de la empresa con el mismo NIT (CF se repite sin problema).
// La base lo rechaza (suppliers_nit_uidx); aquí se avisa mientras se escribe.
export function nitRepetido(existentes: Proveedor[], nit: string, propioId: string | null): Proveedor | undefined {
  const limpio = limpiarNit(nit);
  if (limpio === 'CF' || !NIT.test(limpio)) return undefined;
  return existentes.find((p) => p.id !== propioId && limpiarNit(p.nit) === limpio);
}

const esquema = z.object({
  nit: z.string().transform(limpiarNit).refine((n) => NIT.test(n), 'Revise el NIT: solo números y la K final, o CF.'),
  nombre: z.string().trim().min(1, 'Ingrese el nombre del proveedor.').max(120, 'Utilice un nombre más corto.'),
  telefono: z.string().trim(),
  contacto: z.string().trim(),
  documento: z.enum(['general', 'pequeno', 'sin_factura']),
  diasCredito: z.coerce.number({ invalid_type_error: 'Ingrese un número entero, ej. 15.' })
    .int('Días enteros, ej. 15.').min(0, 'Desde 0 (de contado).').max(MAX_DIAS_CREDITO, `Hasta ${MAX_DIAS_CREDITO} días.`),
  // 29_dias_pedido.sql. Sin días repetidos; al mercado se compra el mismo día.
  pedido: z.object({
    forma: z.enum(['preventista', 'mensaje', 'mercado']),
    dias: z.array(z.number().int().min(1).max(7)).transform((d) => Array.from(new Set(d)).sort((a, b) => a - b)),
    entregaEn: z.number().int().min(0).max(MAX_DIAS_ENTREGA, `Hasta ${MAX_DIAS_ENTREGA} días.`),
    cadaSemanas: z.number().int().min(1).max(MAX_CADA_SEMANAS),
    desde: z.string().nullable(),
  }).transform((p) => ({ ...p, entregaEn: p.forma === 'mercado' ? 0 : p.entregaEn, desde: p.cadaSemanas > 1 ? p.desde : null }))
    .refine((p) => p.cadaSemanas === 1 || p.desde !== null, 'Indique si esta semana le toca.'),
});

export type ProveedorValido = z.output<typeof esquema>;

// Errores por campo, o los datos listos para guardar.
export function validarProveedor(datos: FormaProveedorDatos):
  { ok: true; datos: ProveedorValido } | { ok: false; errores: Partial<Record<keyof FormaProveedorDatos, string>> } {
  const r = esquema.safeParse(datos);
  if (r.success) return { ok: true, datos: r.data };
  const errores: Partial<Record<keyof FormaProveedorDatos, string>> = {};
  r.error.issues.forEach((i) => {
    const campo = i.path[0] as keyof FormaProveedorDatos;
    errores[campo] ??= i.message;
  });
  return { ok: false, errores };
}

export function aProveedor(f: SupplierRow): Proveedor {
  return {
    id: f.id, nit: f.nit, nombre: f.name, telefono: f.phone, contacto: f.contact_name,
    diasCredito: f.credit_days, documento: f.tax_regime, archivado: f.archived,
    pedido: { forma: f.order_mode, dias: f.order_days, entregaEn: f.delivery_lag, cadaSemanas: f.every_weeks, desde: f.cycle_start },
  };
}

export function aForma(p: Proveedor): FormaProveedorDatos {
  return {
    nit: p.nit, nombre: p.nombre, telefono: p.telefono ?? '', contacto: p.contacto ?? '', diasCredito: String(p.diasCredito),
    documento: p.documento, pedido: p.pedido,
  };
}

// Solo la factura de régimen general trae IVA que se descuenta: ahí el
// costo que se anota con IVA se guarda sin IVA.
export const separaIva = (p: Pick<Proveedor, 'documento'> | undefined) => !p || p.documento === 'general';

export const TEXTO_DOCUMENTO: Record<Proveedor['documento'], { nombre: string; ayuda: string }> = {
  general: { nombre: 'Factura', ayuda: 'Factura normal, con IVA.' },
  pequeno: { nombre: 'Pequeño contribuyente', ayuda: 'Dice «no genera derecho a crédito fiscal».' },
  sin_factura: { nombre: 'Sin factura', ayuda: 'No da factura: notas, recibos o nada.' },
};

// "De contado" o "Crédito 30 días".
export const textoCredito = (dias: number) => (dias === 0 ? 'De contado' : `Crédito ${dias} día${dias === 1 ? '' : 's'}`);

// Permisos de 13_arranque.sql: proveedores.editar y compra.recibir.
export const editaProveedores = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => EDITAN_PROVEEDORES.includes(r));
export const facturaCompras = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => FACTURAN_COMPRAS.includes(r));
// compra.anular (27_anular_compra.sql).
export const anulaCompras = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => ANULAN_COMPRAS.includes(r));
export const pideCompras = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => PIDEN_COMPRAS.includes(r));
// compra.revisar (60_compra_en_ruta.sql): comparar lo que llega con el ticket, sin tocar costos.
const REVISAN_COMPRAS = ['gerente', 'bodeguero', 'cajero', 'permiso:compra.revisar'];
export const revisaCompras = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => REVISAN_COMPRAS.includes(r));
export const recibeCompras = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => RECIBEN_COMPRAS.includes(r));
