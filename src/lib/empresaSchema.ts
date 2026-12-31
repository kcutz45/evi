/**
 * empresaSchema.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Validación del formulario "Nueva empresa".
 *
 * POR QUÉ EXISTE: Las mismas reglas que pone la base (01_base.sql:
 *            código de 1 a 6 letras o números, NIT obligatorio) se
 *            revisan antes de enviar, para avisar en el campo y no con
 *            un error del servidor.
 *
 * USADO EN:   components/erp/NuevaEmpresaForm.tsx,
 *             components/erp/configuracion/HojaDatosNegocio.tsx
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { RUBROS } from '@/types/erp';

export const empresaSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{1,6}$/, 'De 1 a 6 letras o números, sin espacios (ej. ABA).'),
  nombre: z.string().trim().min(1, 'Ingrese el nombre.').max(80, 'Máximo 80 letras.'),
  nit: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{1,12}[0-9K]$/, 'NIT sin guion (ej. 1234567K).'),
  rubro: z.enum(RUBROS, { errorMap: () => ({ message: 'Seleccione el rubro.' }) }),
});

// Al registrarse queda «CF» (48_registro.sql): se acepta para poder cambiar solo el nombre.
export const datosNegocioSchema = empresaSchema.pick({ nombre: true }).extend({
  nit: z.string().trim().toUpperCase().regex(/^(CF|[0-9]{1,12}[0-9K])$/, 'NIT sin guion (ej. 1234567K) o CF.'),
});
