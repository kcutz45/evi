/**
 * transferencias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Validar lo que manda transfer_queue, separar la cola en
 *            «por confirmar» y «revisadas», sumar lo pendiente y armar
 *            los textos de cada fila.
 *
 * POR QUÉ EXISTE: La RPC devuelve jsonb sin tipos; si falta correr el
 *            SQL 41 se avisa claro. Las reglas de la cola (qué va primero,
 *            cuántos días lleva esperando) se prueban sin pantalla.
 *
 * DEPENDE DE: zod, lib/constants.ts, lib/formasPago.ts, types/transferencias.ts
 * USADO EN:   services/erp/transferenciaService.ts, hooks/useTransferencias.ts,
 *             components/erp/caja/transferencias/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import type { TransferenciaEntrante } from '@/types/transferencias';
import { CENTAVOS, MS_POR_DIA } from './constants';
import { nombreFormaPago } from './formasPago';

const texto = z.string().nullable();

const fila = z.object({
  id: z.string(), estado: z.enum(['por_confirmar', 'confirmada', 'no_llego']), monto: z.number(),
  forma: z.string(), referencia: texto, cuenta: z.string(), creado_en: z.string(), cliente: texto,
  ventas: z.array(z.string()), es_abono: z.boolean(), cobro: z.string(), revisado_por: texto,
  revisado_en: texto, nota: texto,
}).transform((t): TransferenciaEntrante => ({
  id: t.id, estado: t.estado, monto: t.monto, forma: t.forma, referencia: t.referencia, cuenta: t.cuenta,
  creadoEn: t.creado_en, cliente: t.cliente, ventas: t.ventas, esAbono: t.es_abono, cobro: t.cobro,
  revisadoPor: t.revisado_por, revisadoEn: t.revisado_en, nota: t.nota,
}));

export const colaTransferenciasSchema = z.array(fila);

export const SIN_PERMISO_TRANSFERENCIAS = 'Las transferencias las confirma el Dueño, el gerente o el contador.';

export interface ColaSeparada {
  porConfirmar: TransferenciaEntrante[];
  revisadas: TransferenciaEntrante[];
  /** Lo que falta confirmar, en quetzales. */
  totalPorConfirmar: number;
  /** Cuántas quedaron marcadas «no llegó» (siguen esperando que el Dueño decida). */
  noLlegaron: number;
}

// La base manda las pendientes de la más vieja a la más nueva.
export function separarCola(cola: TransferenciaEntrante[]): ColaSeparada {
  const porConfirmar = cola.filter((t) => t.estado === 'por_confirmar');
  // Revisadas: lo último que se revisó, primero.
  const revisadas = cola.filter((t) => t.estado !== 'por_confirmar')
    .sort((a, b) => (b.revisadoEn ?? '').localeCompare(a.revisadoEn ?? ''));
  const centavos = porConfirmar.reduce((s, t) => s + Math.round(t.monto * CENTAVOS), 0);
  return {
    porConfirmar, revisadas, totalPorConfirmar: centavos / CENTAVOS,
    noLlegaron: revisadas.filter((t) => t.estado === 'no_llego').length,
  };
}

// «Venta V-000024», «Ventas V-000022, V-000023» o «Abono a su cuenta».
export function deDondeViene(t: TransferenciaEntrante): string {
  if (t.esAbono) return 'Abono a su cuenta';
  if (t.ventas.length === 0) return 'Venta';
  return `${t.ventas.length === 1 ? 'Venta' : 'Ventas'} ${t.ventas.join(', ')}`;
}

// «Transferencia · Banrural · boleta 123456» (sin boleta: «sin número de boleta»).
export function comoEntro(t: TransferenciaEntrante): string {
  const boleta = t.referencia ? `boleta ${t.referencia}` : 'sin número de boleta';
  return [nombreFormaPago(t.forma), t.cuenta, boleta].join(' · ');
}

// Días completos que lleva esperando (0 = de hoy). Para avisar las viejas.
export function diasEsperando(creadoEn: string, ahora: Date = new Date()): number {
  const ms = ahora.getTime() - new Date(creadoEn).getTime();
  return Math.max(0, Math.floor(ms / MS_POR_DIA));
}
