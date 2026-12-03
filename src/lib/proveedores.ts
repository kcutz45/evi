/**
 * proveedores.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del formulario de proveedor: NIT válido (o CF),
 *            nombre, teléfono y días de crédito; y pasar de la fila de
 *            la base al proveedor de la pantalla.
 *
 * POR QUÉ EXISTE: La base rechaza un NIT con guion o días fuera de
 *            0-180 con un error técnico. Aquí se limpia lo que se puede
 *            ("1234567-8" → "12345678") y se explica lo que falta.
 *
 * DEPENDE DE: lib/constants.ts, types/compras.ts
 * USADO EN:   services/erp/compraService.ts, hooks/useProveedores.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { EDITAN_PROVEEDORES, FACTURAN_COMPRAS, MAX_DIAS_CREDITO, RECIBEN_COMPRAS } from '@/lib/constants';
import type { FormaProveedorDatos, Proveedor, SupplierRow } from '@/types/compras';

export const FORMA_PROVEEDOR_VACIA: FormaProveedorDatos = { nit: '', nombre: '', telefono: '', contacto: '', diasCredito: '0', documento: 'general' };

// Mismo patrón que suppliers.nit: CF o dígitos con verificador (número o K).
const NIT = /^(CF|[0-9]{1,12}[0-9K])$/;

export const limpiarNit = (nit: string) => nit.toUpperCase().replace(/[\s-]/g, '') || 'CF';

const esquema = z.object({
  nit: z.string().transform(limpiarNit).refine((n) => NIT.test(n), 'Revisá el NIT: solo números y la K final, o CF.'),
  nombre: z.string().trim().min(1, 'Escribí el nombre del proveedor.').max(120, 'Usá un nombre más corto.'),
  telefono: z.string().trim(),
  contacto: z.string().trim(),
  documento: z.enum(['general', 'pequeno', 'sin_factura']),
  diasCredito: z.coerce.number().int('Días enteros, ej. 15.').min(0, 'Desde 0 (de contado).').max(MAX_DIAS_CREDITO, `Hasta ${MAX_DIAS_CREDITO} días.`),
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
  };
}

export function aForma(p: Proveedor): FormaProveedorDatos {
  return { nit: p.nit, nombre: p.nombre, telefono: p.telefono ?? '', contacto: p.contacto ?? '', diasCredito: String(p.diasCredito), documento: p.documento };
}

// Solo la factura de régimen general trae IVA que se descuenta: ahí el
// costo que se anota con IVA se guarda sin IVA.
export const separaIva = (p: Pick<Proveedor, 'documento'> | undefined) => !p || p.documento === 'general';

export const TEXTO_DOCUMENTO: Record<Proveedor['documento'], { nombre: string; ayuda: string }> = {
  general: { nombre: 'Factura', ayuda: 'Factura normal, con IVA.' },
  pequeno: { nombre: 'Factura pequeño contrib.', ayuda: 'Dice «no genera derecho a crédito fiscal».' },
  sin_factura: { nombre: 'Recibos o nada', ayuda: 'No da factura: notas, recibos o nada.' },
};

// "De contado" o "Crédito 30 días".
export const textoCredito = (dias: number) => (dias === 0 ? 'De contado' : `Crédito ${dias} día${dias === 1 ? '' : 's'}`);

// Permisos de 13_arranque.sql: proveedores.editar y compra.recibir.
export const editaProveedores = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => EDITAN_PROVEEDORES.includes(r));
export const facturaCompras = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => FACTURAN_COMPRAS.includes(r));
export const recibeCompras = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => RECIBEN_COMPRAS.includes(r));
