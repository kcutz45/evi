/**
 * useRevisarEntrega.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Estado de la revisión de una entrega: cuánto llegó de cada producto,
 *            dónde se guarda y el guardado.
 *
 * POR QUÉ EXISTE: El cajero solo corrige lo que no llegó igual (dueño, 28-dic-2026).
 *
 * DEPENDE DE: lib/revisarEntrega.ts, hooks/useEnvio.ts, hooks/useRecepcion.ts (ubicación),
 *             services/erp/rutaService.ts
 * USADO EN:   components/erp/compras/revisar/RevisarEntrega.tsx
 * ---------------------------------------------------------------
 */
import { useState } from 'react';
import { aPayloadRevision, faltaEnRevision, lineasRevision, renglonNuevo, type LineaRevision, type RenglonRevision } from '@/lib/revisarEntrega';
import { porSabor } from '@/lib/sabores';
import { revisarPedido } from '@/services/erp/rutaService';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { useAvisoAlSalir } from './useAvisoAlSalir';
import { useEnvio } from './useEnvio';
import { useUbicacion } from './useRecepcion';

export function useRevisarEntrega(companyId: string, pedido: Pedido, datos: DatosInventario) {
  const [lineas, setLineas] = useState<LineaRevision[]>(() => lineasRevision(pedido, porSabor(datos.productos)));
  const { ubicacionId, elegirUbicacion } = useUbicacion(companyId, datos);
  const [marcar, setMarcar] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const envio = useEnvio();
  useAvisoAlSalir(tocado && !guardado);
  const enLinea = (lineaId: string, cambio: (rs: RenglonRevision[]) => RenglonRevision[]) => {
    setTocado(true);
    setLineas((ls) => ls.map((l) => (l.linea.id === lineaId ? { ...l, renglones: cambio(l.renglones) } : l)));
  };
  const falta = faltaEnRevision(lineas, ubicacionId);
  const guardar = async (): Promise<boolean> => {
    const ok = await envio.enviar((clave) => revisarPedido(companyId, clave, aPayloadRevision(pedido.id, ubicacionId, lineas)));
    if (ok) setGuardado(true);
    return ok;
  };
  return {
    lineas, ubicacionId, falta, marcar, tocado: tocado && !guardado, ...envio, guardar,
    elegirUbicacion, marcarFaltas: () => setMarcar(true),
    cambiar: (lineaId: string, clave: string, cambio: Partial<RenglonRevision>) =>
      enLinea(lineaId, (rs) => rs.map((r) => (r.clave === clave ? { ...r, ...cambio } : r))),
    otroLote: (lineaId: string) => enLinea(lineaId, (rs) => [...rs, renglonNuevo('')]),
    quitarLote: (lineaId: string, clave: string) => enLinea(lineaId, (rs) => rs.filter((r) => r.clave !== clave)),
  };
}

export type FormaRevision = ReturnType<typeof useRevisarEntrega>;
