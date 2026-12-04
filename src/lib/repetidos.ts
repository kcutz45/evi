/**
 * repetidos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Detecta lo que parece repetido antes de guardar: una
 *            entrega del mismo proveedor ya recibida hoy, o un pedido
 *            abierto con el mismo proveedor.
 *
 * POR QUÉ EXISTE: Prueba de errores con Codex: la clave de idempotencia
 *            evita el doble clic, pero no recibir otra vez la misma
 *            entrega (volver atrás y empezar de nuevo) ni pedirle dos
 *            veces lo mismo. No bloquea: avisa. Funciones puras.
 *
 * DEPENDE DE: lib/dates.ts, lib/pedidos.ts
 * USADO EN:   components/erp/compras/recepcion/RevisarRecepcion.tsx,
 *             components/erp/compras/pedidos/PasosPedido.tsx
 * ---------------------------------------------------------------
 */
import { hoyGT } from '@/lib/dates';
import { estaAbierto } from '@/lib/pedidos';
import type { Recepcion } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';

// La entrega guarda la hora completa (confirmed_at): se pasa al día de Guatemala.
const diaDe = (iso: string) => (iso.includes('T') ? hoyGT(new Date(iso)) : iso.slice(0, 10));

export const recibidasHoy = (recepciones: Recepcion[], proveedorId: string, hoy: string = hoyGT()): Recepcion[] =>
  recepciones.filter((r) => r.proveedorId === proveedorId && diaDe(r.fecha) === hoy);

export const pedidosAbiertosDe = (pedidos: Pedido[], proveedorId: string): Pedido[] =>
  pedidos.filter((p) => p.proveedorId === proveedorId && estaAbierto(p));

// «a las 10:35» si se sabe la hora.
export function horaDe(iso: string): string {
  if (!iso.includes('T')) return '';
  const hora = new Intl.DateTimeFormat('es-GT', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guatemala' }).format(new Date(iso));
  return ` a las ${hora}`;
}
