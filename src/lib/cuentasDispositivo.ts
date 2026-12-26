/**
 * cuentasDispositivo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de «quién ya entró en este dispositivo»: leer
 *            la lista guardada, sumar a alguien y quitarlo.
 *
 * POR QUÉ EXISTE: Pedido del dueño (24-dic-2026): el teléfono se escribe
 *            una sola vez por dispositivo; después solo se pide el PIN.
 *            Se guarda nombre y teléfono (o correo), NUNCA el PIN ni la
 *            contraseña. Es una lista
 *            porque en la tienda varias personas usan el mismo aparato.
 *
 * DEPENDE DE: zod, lib/constants.ts
 * USADO EN:   hooks/useCuentasDispositivo.ts, components/auth/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { MAX_CUENTAS_DISPOSITIVO } from './constants';
import { correoDePersonal, telefonoLegible } from './personal';

// Personal: teléfono y PIN. Dueño registrado por su cuenta: correo y contraseña.
const conTelefono = z.object({ telefono: z.string().regex(/^\d{11}$/), nombre: z.string() });
const conCorreo = z.object({ correo: z.string().email(), nombre: z.string() });
const cuentaSchema = z.union([conTelefono, conCorreo]);
export type CuentaDispositivo = z.infer<typeof cuentaSchema>;

export const usaPin = (c: CuentaDispositivo) => 'telefono' in c;
// Con qué correo se entra a Supabase; también identifica a la cuenta en la lista.
export const correoDe = (c: CuentaDispositivo) => ('telefono' in c ? correoDePersonal(c.telefono) : c.correo.toLowerCase());
export const usuarioVisible = (c: CuentaDispositivo) => ('telefono' in c ? telefonoLegible(c.telefono) : c.correo);

// Lo guardado puede estar roto o editado a mano: si no cumple, se empieza de cero.
export function leerCuentas(texto: string | null): CuentaDispositivo[] {
  if (!texto) return [];
  try {
    const r = z.array(cuentaSchema).safeParse(JSON.parse(texto));
    return r.success ? r.data.slice(0, MAX_CUENTAS_DISPOSITIVO) : [];
  } catch {
    return [];
  }
}

// La última persona que entró queda primero.
export function sumarCuenta(lista: CuentaDispositivo[], nueva: CuentaDispositivo): CuentaDispositivo[] {
  return [nueva, ...quitarCuenta(lista, correoDe(nueva))].slice(0, MAX_CUENTAS_DISPOSITIVO);
}

export function quitarCuenta(lista: CuentaDispositivo[], correo: string): CuentaDispositivo[] {
  return lista.filter((c) => correoDe(c) !== correo);
}

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return partes.slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('') || '·';
}
