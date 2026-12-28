/**
 * useElegirCliente.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir al cliente de la venta: buscar, mover el cursor, Enter y
 *            registrar uno nuevo con su tipo de precio.
 *
 * POR QUÉ EXISTE: Lo usan la ventana (F8, cobro) de Vender, que se
 *            abre con el primer producto (dueño, 28-dic-2026).
 *
 * DEPENDE DE: hooks/useClientesVenta.ts, hooks/useTipoPrecio.ts, lib/clientesVenta.ts
 * USADO EN:   components/erp/vender/HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { opcionesCliente, type OpcionBuscar } from '@/components/erp/vender/BuscarClienteVenta';
import { useClientesVenta } from '@/hooks/useClientesVenta';
import { useTipoPrecio } from '@/hooks/useTipoPrecio';
import { borradorDesdeBusqueda, type FormaClienteRapido } from '@/lib/clientesVenta';
import type { ClienteVenta } from '@/types/ventas';

// Enter con texto: lo marcado. Sin clientes que coincidan, abre el alta rápida con el texto.
function resolverEnter(opciones: OpcionBuscar[], cursor: number, elegir: (c: ClienteVenta | null) => void, abrirNuevo: () => void) {
  if (opciones.every((o) => o === null)) { abrirNuevo(); return; }
  elegir(opciones[Math.min(cursor, opciones.length - 1)] ?? null);
}

// La pistola escribe un código completo en un instante; una persona no.
const LARGO_CODIGO = 6;
const MS_POR_TECLA = 30;

export function useElegirCliente(companyId: string, puedePrecios: boolean, elegir: (c: ClienteVenta | null) => void, alEscanear?: (codigo: string) => void) {
  const inicio = useRef(0);
  const c = useClientesVenta(companyId);
  const tipoPrecio = useTipoPrecio(companyId, null, puedePrecios);
  const [creando, setCreando] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [forma, setForma] = useState<FormaClienteRapido>({ nit: '', nombre: '', telefono: '' });
  const opciones = opcionesCliente(c.lista, c.texto);
  const abrirNuevo = () => { c.limpiarError(); setForma(borradorDesdeBusqueda(c.texto)); setCreando(true); };
  const guardarNuevo = async () => { const creado = await c.crear(forma); if (creado) elegir(creado); };
  const alEnter = async () => {
    const q = c.texto.trim();
    if (!q) return elegir(opciones[cursor] ?? null);
    if (alEscanear && q.length >= LARGO_CODIGO && performance.now() - inicio.current < q.length * MS_POR_TECLA) return alEscanear(q);
    const vieja = q !== c.consultaCargada || c.buscando;
    const fuente = vieja ? await c.buscarAhora(q) : c.lista;
    // Si la lista cambió con el Enter, el cursor ya no apunta a lo que se veía: la primera.
    if (fuente) resolverEnter(opcionesCliente(fuente, q), vieja ? 0 : cursor, elegir, abrirNuevo);
  };
  return {
    texto: c.texto, buscando: c.buscando, guardando: c.guardando, error: c.error, recargar: c.recargar, tipoPrecio,
    creando, cursor, setCursor, forma, opciones, elegir, abrirNuevo, guardarNuevo, alEnter: () => void alEnter(),
    setTexto: (t: string) => { if (!c.texto) inicio.current = performance.now(); setCursor(0); c.setTexto(t); },
    cambiar: (x: Partial<FormaClienteRapido>) => { c.limpiarError(); setForma((f) => ({ ...f, ...x })); },
    volver: () => { c.limpiarError(); setCreando(false); },
  };
}

export type ElegirClienteHook = ReturnType<typeof useElegirCliente>;
