/**
 * useBuscadorVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El buscador del punto de venta: lo escrito, los resultados
 *            mientras se escribe y la búsqueda inmediata al dar Enter
 *            (el lector de código escribe todo de golpe y da Enter).
 *
 * POR QUÉ EXISTE: Si una respuesta vieja llega después de una nueva, se
 *            ignora (cada pedido lleva su número); así la lista nunca
 *            muestra lo de una búsqueda anterior.
 *
 * DEPENDE DE: services/erp/ventaService.ts, lib/busquedaTolerante.ts, lib/constants.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ESPERA_BUSQUEDA_VENTA_MS, MIN_LETRAS_BUSQUEDA_VENTA } from '@/lib/constants';
import { parecidos } from '@/lib/busquedaTolerante';
import { extraerCantidad } from '@/lib/entradaVenta';
import type { BusquedaMadre } from '@/lib/madreSchemas';
import { buscarMadre, nombresParaVender, productosConLista } from '@/services/erp/ventaService';

export interface LecturaBusqueda {
  r: BusquedaMadre;
  cantidad: number;
  consulta: string;
}

const vacia = (r: BusquedaMadre) => !r.codigo && !r.noVendible && r.productos.length === 0;

// Sin tilde o con una falta («asetaminofen»): se comparan los nombres del catálogo. Si algo falla, queda sin resultados.
async function conParecidos(companyId: string, r: BusquedaMadre, consulta: string, listaId?: string): Promise<BusquedaMadre> {
  if (!vacia(r) || !/[a-záéíóúñ]{3}/i.test(consulta)) return r;
  try {
    const ids = parecidos(await nombresParaVender(companyId), consulta);
    return ids.length === 0 ? r : { ...r, productos: await productosConLista(companyId, ids, listaId ?? null) };
  } catch {
    return r;
  }
}

// Busca usando la consulta sin prefijo («5 coca» → «coca»); si no halla nada, prueba el texto completo (ej. «7 up»).
async function buscarConCantidad(companyId: string, cajaId: string, texto: string, listaId?: string): Promise<LecturaBusqueda> {
  const { cantidad, consulta } = extraerCantidad(texto);
  const r = await buscarMadre(companyId, cajaId, consulta, listaId);
  if (cantidad > 1 && vacia(r)) {
    const entero = await buscarMadre(companyId, cajaId, texto.trim(), listaId);
    if (!vacia(entero)) return { r: entero, cantidad: 1, consulta: texto.trim() };
  }
  return { r: await conParecidos(companyId, r, consulta, listaId), cantidad, consulta };
}

// Mientras se escribe, busca cuando se deja de teclear un momento.
function useBuscarAlTeclear(texto: string, buscar: (q: string) => Promise<unknown>, olvidar: () => void, saltar: { current: boolean }) {
  useEffect(() => {
    if (saltar.current) { saltar.current = false; return undefined; }
    if (extraerCantidad(texto).consulta.length < MIN_LETRAS_BUSQUEDA_VENTA) return olvidar();
    const reloj = window.setTimeout(() => void buscar(texto), ESPERA_BUSQUEDA_VENTA_MS);
    return () => window.clearTimeout(reloj);
  }, [texto, buscar, olvidar, saltar]);
}

async function leerSeguro(companyId: string, cajaId: string | null, listaId: string | null, q: string,
  setError: (e: string) => void): Promise<LecturaBusqueda | null> {
  if (!cajaId) return null;
  try {
    return await buscarConCantidad(companyId, cajaId, q, listaId ?? undefined);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'No fue posible buscar.');
    return null;
  }
}

// listaId: la lista de precios del cliente elegido (null = la principal), la misma con que cobra confirm_sale.
export function useBuscadorVenta(companyId: string, cajaId: string | null, listaId: string | null) {
  const [texto, setTexto] = useState('');
  const [resultado, setResultado] = useState<BusquedaMadre | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pedido = useRef(0);
  const saltar = useRef(false);
  const olvidar = useCallback(() => { pedido.current++; setResultado(null); setCantidad(1); setError(null); setBuscando(false); }, []);
  const buscar = useCallback(async (q: string): Promise<LecturaBusqueda | null> => {
    if (!cajaId) return null;
    const n = ++pedido.current;
    setBuscando(true);
    setError(null);
    const res = await leerSeguro(companyId, cajaId, listaId, q, (e) => { if (n === pedido.current) setError(e); });
    if (n === pedido.current) {
      if (res) { setResultado(res.r); setCantidad(res.cantidad); }
      setBuscando(false);
    }
    return n === pedido.current ? res : null;
  }, [companyId, cajaId, listaId]);
  const leer = useCallback((q: string) => leerSeguro(companyId, cajaId, listaId, q, setError), [companyId, cajaId, listaId]);
  useBuscarAlTeclear(texto, buscar, olvidar, saltar);
  const limpiar = useCallback(() => { olvidar(); setTexto(''); }, [olvidar]);
  const mostrar = useCallback((q: string, r: BusquedaMadre, cant = 1) => { saltar.current = true; setTexto(q); setResultado(r); setCantidad(cant); }, []);
  return { texto, setTexto, resultado, cantidad, buscando, error, buscar, leer, mostrar, limpiar };
}
