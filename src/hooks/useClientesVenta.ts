/**
 * useClientesVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Busca clientes por NIT o nombre y crea un cliente rápido
 *            desde la ventana F8 de /vender, exponiendo estado de carga
 *            y errores sin que el componente toque Supabase.
 *
 * POR QUÉ EXISTE: Separa la orquestación de datos de HojaClienteVenta
 *            (arquitectura EVI_SPEC §2.1: services → hooks → components).
 *
 * DEPENDE DE: services/erp/clienteService.ts, lib/clientesVenta.ts,
 *             lib/constants.ts
 * USADO EN:   components/erp/vender/HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { validarClienteRapido, type FormaClienteRapido } from '@/lib/clientesVenta';
import { ESPERA_BUSQUEDA_VENTA_MS } from '@/lib/constants';
import { buscarClientesVenta, crearClienteRapido } from '@/services/erp/clienteService';
import type { ClienteVenta } from '@/types/ventas';

async function guardarClienteRapido(
  companyId: string,
  forma: FormaClienteRapido,
  setGuardando: (v: boolean) => void,
  setError: (e: string | null) => void,
): Promise<ClienteVenta | null> {
  const valid = validarClienteRapido(forma);
  if (!valid.ok) { setError(valid.error); return null; }
  setGuardando(true);
  setError(null);
  try {
    return await crearClienteRapido(companyId, valid.datos);
  } catch (e) {
    setError(e instanceof Error ? e.message : 'No fue posible guardar el cliente.');
    return null;
  } finally {
    setGuardando(false);
  }
}

export function useClientesVenta(companyId: string) {
  const [texto, setTexto] = useState('');
  const [lista, setLista] = useState<ClienteVenta[]>([]);
  const [consultaCargada, setConsultaCargada] = useState('');
  const [buscando, setBuscando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pedido = useRef(0);
  const consultaCargadaRef = useRef<string | null>(null);

  const cargar = useCallback(async (q: string): Promise<ClienteVenta[] | null> => {
    const n = ++pedido.current;
    setBuscando(true);
    setError(null);
    try {
      const res = await buscarClientesVenta(companyId, q);
      if (n !== pedido.current) return null;
      consultaCargadaRef.current = q.trim();
      setConsultaCargada(q.trim());
      setLista(res);
      return res;
    } catch (e) {
      if (n === pedido.current) setError(e instanceof Error ? e.message : 'No fue posible buscar clientes.');
      return null;
    } finally {
      if (n === pedido.current) setBuscando(false);
    }
  }, [companyId]);

  useEffect(() => {
    if (texto.trim() !== consultaCargadaRef.current) setBuscando(true);
    const reloj = window.setTimeout(() => void cargar(texto), texto.trim() ? ESPERA_BUSQUEDA_VENTA_MS : 0);
    return () => window.clearTimeout(reloj);
  }, [texto, cargar]);

  const crear = useCallback((forma: FormaClienteRapido) => guardarClienteRapido(companyId, forma, setGuardando, setError), [companyId]);

  return {
    texto, setTexto, lista, consultaCargada, buscando, guardando, error,
    limpiarError: () => setError(null), buscarAhora: cargar, crear, recargar: () => void cargar(texto),
  };
}
