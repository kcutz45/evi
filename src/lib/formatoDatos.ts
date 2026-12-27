/**
 * formatoDatos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las formas de escribir los nombres y el código interno que
 *            puede elegir una empresa, con su ejemplo y su validación.
 *
 * POR QUÉ EXISTE: La regla la aplica la base (55_formato_datos.sql); aquí
 *            solo está lo que la pantalla necesita para preguntarla.
 *
 * DEPENDE DE: zod
 * USADO EN:   services/erp/formatoDatosService.ts, components/erp/formato/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';

export const FORMAS_NOMBRE = ['titulo', 'mayusculas', 'minusculas', 'libre'] as const;
export type FormaNombre = (typeof FORMAS_NOMBRE)[number];

export const TEXTO_FORMA: Record<FormaNombre, { titulo: string; ejemplo: string }> = {
  titulo: { titulo: 'Primera letra mayúscula', ejemplo: 'Ibuprofeno 400 mg' },
  mayusculas: { titulo: 'Todo en mayúsculas', ejemplo: 'IBUPROFENO 400 MG' },
  minusculas: { titulo: 'Todo en minúsculas', ejemplo: 'ibuprofeno 400 mg' },
  libre: { titulo: 'Como se escriba', ejemplo: 'Sin cambios' },
};

export const DIGITOS_CODIGO = [3, 4, 5, 6, 7, 8] as const;
export const MAX_LETRAS_CODIGO = 6;
// Tope del número inicial: 99 999 999.
export const MAX_CIFRAS_INICIO = 8;

const esquema = z.object({
  // null: la empresa todavía no elige.
  nombres: z.enum(FORMAS_NOMBRE).nullable(),
  prefijo: z.string(),
  digitos: z.number(),
  numero: z.number(),
  siguiente: z.string(),
});
export type FormatoDatos = z.infer<typeof esquema>;
// desde: null = la numeración sigue donde va.
export type CambioFormato = { nombres: FormaNombre; prefijo: string; digitos: number; desde: number | null };
// siguiente: el código que toca si no se escribe uno; null si no se pudo consultar.
export interface VistaPreviaProducto { nombre: string; marca: string; codigo: string | null; siguiente: string | null }

export function leerFormato(crudo: unknown): FormatoDatos | null {
  const r = esquema.safeParse(crudo);
  return r.success ? r.data : null;
}

// Solo letras sin tilde (á → A) y números, como lo acepta la base.
export const limpiarPrefijo = (texto: string) => texto.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, MAX_LETRAS_CODIGO);

export const codigoDe = (prefijo: string, digitos: number, numero: number) =>
  `${prefijo ? `${prefijo}-` : ''}${String(numero).padStart(digitos, '0')}`;
