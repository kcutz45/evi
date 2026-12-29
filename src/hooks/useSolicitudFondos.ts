/**
 * useSolicitudFondos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Solicitar fondos al Dueño y enterarse, sin salir de la
 *            pantalla, de si ya los entregó o los rechazó.
 *
 * POR QUÉ EXISTE: Quien paga espera con la hoja abierta; así no tiene que
 *            ir a Pendientes a revisar.
 *
 * DEPENDE DE: services/erp/fondosService.ts, lib/uuid.ts
 * USADO EN:   components/erp/fondos/SolicitarFondos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { nuevoUuid } from '@/lib/uuid';
import { estadoSolicitud, pedirFondos, type PedidoFondos } from '@/services/erp/fondosService';

const REVISAR_CADA_MS = 20_000;

export type EstadoFondos = 'sin_pedir' | 'pendiente' | 'aprobada' | 'rechazada';

export function useSolicitudFondos(companyId: string, pedido: PedidoFondos) {
  const clave = useRef(nuevoUuid());
  const [id, setId] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoFondos>('sin_pedir');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || estado !== 'pendiente') return undefined;
    let vivo = true;
    // Si una revisión falla (sin internet), la siguiente lo intenta de nuevo.
    const revisar = () => estadoSolicitud(companyId, id)
      .then((e) => { if (vivo && (e === 'aprobada' || e === 'rechazada')) setEstado(e); })
      .catch(() => undefined);
    const reloj = window.setInterval(() => void revisar(), REVISAR_CADA_MS);
    return () => { vivo = false; window.clearInterval(reloj); };
  }, [companyId, id, estado]);

  const pedir = async () => {
    if (enviando) return;
    setEnviando(true);
    setError(null);
    try {
      // Después de un rechazo es una solicitud nueva.
      if (estado === 'rechazada') clave.current = nuevoUuid();
      setId(await pedirFondos(companyId, clave.current, pedido));
      setEstado('pendiente');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible solicitar los fondos.');
    } finally {
      setEnviando(false);
    }
  };

  return { estado, enviando, error, pedir };
}
