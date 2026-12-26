/**
 * personal.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras del personal de tienda que entra con
 *            teléfono y PIN: normalizar el teléfono, armar su correo
 *            interno y validar lo que llega a /api/erp/personal.
 *
 * POR QUÉ EXISTE: El login (navegador) y la ruta del servidor tienen que
 *            convertir el teléfono al MISMO correo interno; si cada uno lo
 *            hiciera a su modo, la cuenta creada no se podría abrir.
 *
 * DEPENDE DE: zod, lib/constants.ts
 * USADO EN:   app/api/erp/personal/route.ts, services/erp/personalService.ts,
 *             components/auth/*, components/erp/miembros/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import {
  CODIGO_PAIS_GT, DIGITOS_PIN, DIGITOS_TELEFONO_GT, DOMINIO_CORREO_PERSONAL, MAX_LARGO_CODIGO_ROL,
  MAX_LARGO_NOMBRE_PERSONAL,
} from './constants';

const PIN = new RegExp(`^\\d{${DIGITOS_PIN}}$`);
// Otros que se prueban primero (además de las escaleras y repetidos).
const PIN_COMUNES = new Set(['159753', '147258', '000123', '102030', '010203', '123321', '654456']);
const MAX_DIGITOS_DISTINTOS_FACIL = 2;

// «111111», «123456», «654321», «121212», «112233»…: los primeros que alguien prueba.
export function pinFacil(pin: string): boolean {
  const d = pin.split('').map(Number);
  const pasos = d.slice(1).map((n, i) => n - (d[i] ?? 0));
  const escalera = pasos.every((p) => p === pasos[0] && Math.abs(p) <= 1);
  return escalera || PIN_COMUNES.has(pin) || new Set(d).size <= MAX_DIGITOS_DISTINTOS_FACIL;
}

// «5555 1234», «+502 5555-1234» o «50255551234» → «50255551234». Solo Guatemala.
export function normalizarTelefono(texto: string): string | null {
  const digitos = texto.replace(/\D/g, '');
  if (digitos.length === DIGITOS_TELEFONO_GT) return CODIGO_PAIS_GT + digitos;
  const conPais = digitos.length === CODIGO_PAIS_GT.length + DIGITOS_TELEFONO_GT && digitos.startsWith(CODIGO_PAIS_GT);
  return conPais ? digitos : null;
}

// «50255551234» → «5555-1234» para mostrarlo en la tarjeta.
export function telefonoLegible(telefono: string): string {
  const local = telefono.slice(-DIGITOS_TELEFONO_GT);
  const mitad = DIGITOS_TELEFONO_GT / 2;
  return `${local.slice(0, mitad)}-${local.slice(mitad)}`;
}

export function esCorreoDePersonal(correo: string): boolean {
  return correo.endsWith(`@${DOMINIO_CORREO_PERSONAL}`);
}

export function correoDePersonal(telefono: string): string {
  return `${telefono}@${DOMINIO_CORREO_PERSONAL}`;
}

export function pinValido(pin: string): boolean {
  return PIN.test(pin);
}

const telefono = z.string().transform((t, ctx) => {
  const n = normalizarTelefono(t);
  if (n) return n;
  ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'TELEFONO' });
  return z.NEVER;
});
// El servidor también rechaza los PIN fáciles: la ruta se puede llamar sin la pantalla.
const pin = z.string().regex(PIN).refine((p) => !pinFacil(p));

export const crearPersonalSchema = z.object({
  companyId: z.string().uuid(),
  nombre: z.string().trim().min(2).max(MAX_LARGO_NOMBRE_PERSONAL),
  telefono,
  pin,
  rol: z.string().min(1).max(MAX_LARGO_CODIGO_ROL),
});

export const cambiarPinSchema = z.object({
  companyId: z.string().uuid(),
  userId: z.string().uuid(),
  pin,
});

export type NuevoPersonal = z.input<typeof crearPersonalSchema>;
export type CambioDePin = z.input<typeof cambiarPinSchema>;

export type ResultadoNuevoPersonal = { ok: true } | { ok: false; error: string };

// Mismo orden que ve la persona en el formulario.
export function validarNuevoPersonal(p: Omit<NuevoPersonal, 'companyId'>): ResultadoNuevoPersonal {
  if (p.nombre.trim().length < 2) return { ok: false, error: 'Ingrese el nombre de la persona.' };
  if (!normalizarTelefono(p.telefono)) return { ok: false, error: 'El teléfono lleva 8 dígitos, por ejemplo 5555 1234.' };
  if (!pinValido(p.pin)) return { ok: false, error: `El PIN lleva ${DIGITOS_PIN} números.` };
  if (pinFacil(p.pin)) return { ok: false, error: 'Ese PIN es muy fácil de adivinar. Presione «Otro» para generar uno.' };
  if (!p.rol) return { ok: false, error: 'Seleccione qué va a hacer en la empresa.' };
  return { ok: true };
}

// PIN al azar (crypto, no Math.random) que no sea de los fáciles. Los
// bytes de 250 a 255 se descartan para que cada dígito salga parejo.
const BASE = 10;
const TOPE_PAREJO = 250;

export function generarPin(): string {
  let pin = '';
  while (pin.length < DIGITOS_PIN || pinFacil(pin)) {
    if (pin.length === DIGITOS_PIN) pin = '';
    const [byte = TOPE_PAREJO] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < TOPE_PAREJO) pin += String(byte % BASE);
  }
  return pin;
}
