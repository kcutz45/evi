/**
 * useCombos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los combos de la empresa para administrarlos: la lista, los
 *            productos que se pueden poner en un combo y las acciones
 *            (guardar, activar, pausar, terminar, sumar regalos).
 *
 * POR QUÉ EXISTE: La pantalla de combos solo pinta. Cada acción recarga
 *            la lista y deja el mensaje para el aviso.
 *
 * DEPENDE DE: services/erp/comboService.ts, services/erp/productoService.ts,
 *             hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   app/(erp)/productos/combos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { Combo, ComboNuevo } from '@/lib/comboSchemas';
import { ajustarCupo, cambiarEstadoCombo, guardarCombo, listarCombos } from '@/services/erp/comboService';
import { listarProductos } from '@/services/erp/productoService';
import type { Producto } from '@/types/catalogo';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

export type EstadoCombo = 'activa' | 'pausada' | 'terminada';

const HECHO: Record<EstadoCombo, string> = { activa: 'Combo activo y disponible en Vender', pausada: 'Combo pausado', terminada: 'Combo terminado' };

export function useCombos(companyId: string) {
  const combos = useAsyncData<Combo[]>(() => listarCombos(companyId), [], companyId);
  const productos = useAsyncData<Producto[]>(
    async () => (await listarProductos(companyId)).filter((p) => !p.archivado && !p.receta)
      // Lo que no está disponible para la venta tampoco se ofrece en un combo.
      .map((p) => ({ ...p, presentaciones: p.presentaciones.filter((x) => x.vendible) }))
      .filter((p) => p.presentaciones.length > 0), [], companyId);
  const envio = useEnvio();
  const [aviso, setAviso] = useState<string | null>(null);

  const hacer = async (accion: () => Promise<unknown>, texto: string): Promise<boolean> => {
    const ok = await envio.enviar(accion);
    if (ok) { setAviso(texto); combos.recargar(); }
    return ok;
  };

  return {
    combos, productos, enviando: envio.enviando,
    aviso: aviso ?? envio.error,
    cerrarAviso: () => { setAviso(null); envio.cerrarError(); },
    guardar: (id: string | null, c: ComboNuevo) => hacer(() => guardarCombo(companyId, id, c), id ? 'Combo guardado' : 'Combo creado: actívelo para venderlo'),
    cambiarEstado: (id: string, estado: EstadoCombo) => hacer(() => cambiarEstadoCombo(companyId, id, estado), HECHO[estado]),
    sumarRegalos: (id: string, cuantos: number) => hacer(() => ajustarCupo(companyId, id, cuantos), cuantos > 0 ? `+${cuantos} de regalo` : 'Cupo corregido'),
  };
}

export type CombosHook = ReturnType<typeof useCombos>;
