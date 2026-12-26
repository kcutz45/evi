/**
 * presentaciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del formulario de una presentación: nombre, cuánto contiene y precio.
 *
 * POR QUÉ EXISTE: Los mismos límites de 52_guardar_presentacion.sql, explicados antes de guardar.
 *
 * DEPENDE DE: lib/formatCurrency.ts
 * USADO EN:   productos/ficha/HojaPresentacion.tsx, services/erp/presentacionService.ts
 * ---------------------------------------------------------------
 */
import { AVISO_COMA, comaMalPuesta, leerMonto, leerNumero } from '@/lib/formatCurrency';

const MAX_NOMBRE = 40;

export interface FormaPresentacion { nombre: string; contenido: string; precio: string }
export type ErroresPresentacion = Partial<Record<keyof FormaPresentacion, string>>;
// id null = nueva. El precio solo se envía al agregar.
export interface PresentacionAGuardar { id: string | null; nombre: string; contenido: number; precio: number | null }

function errorDePrecio(texto: string): string | undefined {
  if (!texto.trim()) return undefined;
  if (comaMalPuesta(texto)) return AVISO_COMA;
  return (leerMonto(texto) ?? 0) > 0 ? undefined : 'Ingrese un precio mayor a Q0.00.';
}

export function validarPresentacion(f: FormaPresentacion, id: string | null):
  { ok: true; datos: PresentacionAGuardar } | { ok: false; errores: ErroresPresentacion } {
  const nombre = f.nombre.trim();
  const contenido = comaMalPuesta(f.contenido) ? null : leerNumero(f.contenido);
  const errores: ErroresPresentacion = {};
  if (!nombre) errores.nombre = 'Ingrese el nombre.';
  if (nombre.length > MAX_NOMBRE) errores.nombre = `Máximo ${MAX_NOMBRE} letras.`;
  if (contenido === null || contenido <= 0) errores.contenido = 'Ingrese un número mayor que 0.';
  const precio = errorDePrecio(f.precio);
  if (precio) errores.precio = precio;
  if (Object.keys(errores).length > 0 || contenido === null) return { ok: false, errores };
  return { ok: true, datos: { id, nombre, contenido, precio: f.precio.trim() ? leerMonto(f.precio) : null } };
}
