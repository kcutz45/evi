/**
 * panelBloques.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Forma (Zod) de las partes nuevas del Panel que manda
 *            today_panel (SQL 46): dinero, lo recibido hoy y la
 *            preferencia de bloques de cada persona; y los tipos que
 *            usan los componentes del Panel.
 *
 * POR QUÉ EXISTE: El Panel de 6 bloques (docs/PANEL_INVESTIGACION.md)
 *            necesita estos datos ya en camelCase y validados. Si la
 *            base manda una clave de bloque que la app no conoce (una
 *            versión vieja o nueva), se ignora en vez de romper.
 *
 * DEPENDE DE: zod
 * USADO EN:   lib/panelHoy.ts, services/erp/panelService.ts,
 *             components/erp/PanelInicio.tsx (ronda 17)
 * ---------------------------------------------------------------
 */
import { z } from 'zod';

const monto = z.coerce.number();

// Mismo orden y mismas claves que app.panel_block_keys() en el SQL 46.
export const BLOQUES_PANEL = ['cifras', 'hoy', 'ventas_mes', 'mas_vendido', 'recibido', 'dinero'] as const;
export type ClaveBloquePanel = (typeof BLOQUES_PANEL)[number];

const esBloque = (x: string): x is ClaveBloquePanel => (BLOQUES_PANEL as readonly string[]).includes(x);
const listaBloques = z.array(z.string()).transform((l) => l.filter(esBloque));

export const preferenciaPanelSchema = z.object({ orden: listaBloques, ocultos: listaBloques });
export type PreferenciaPanel = z.infer<typeof preferenciaPanelSchema>;

export const dineroPanelSchema = z
  .object({
    total: monto,
    caja_abierta: z.object({ nombre: z.string(), esperado: monto }).nullable(),
    cuentas: z.array(z.object({
      id: z.string(),
      nombre: z.string(),
      tipo: z.enum(['efectivo', 'banco', 'tarjeta', 'billetera']),
      saldo: monto,
    })),
  })
  .transform(({ caja_abierta, ...resto }) => ({ ...resto, cajaAbierta: caja_abierta }));
export type DineroPanel = z.infer<typeof dineroPanelSchema>;

export const recibidoPanelSchema = z.object({
  total: monto,
  cantidad: z.coerce.number().int(),
  entregas: z.array(z.object({ id: z.string(), proveedor: z.string(), numero: z.string().nullable(), valor: monto })),
});
export type RecibidoPanel = z.infer<typeof recibidoPanelSchema>;
