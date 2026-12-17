/**
 * useVarianteProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La hoja de una variante en la ficha del producto: abrirla
 *            nueva o para corregir una, lo escrito, lo que falta y guardar.
 *
 * POR QUÉ EXISTE: Las variantes ahora se agregan una por una con sus
 *            códigos y su precio propio (pedido del cliente, 17-dic-2026).
 *
 * DEPENDE DE: hooks/useEnvio.ts, lib/variantes.ts, services/erp/varianteService.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { aVarianteAGuardar, faltasVariante, formaVariante, type FormaVariante } from '@/lib/variantes';
import { guardarVariante } from '@/services/erp/varianteService';
import type { FichaProducto } from '@/types/precios';
import { useEnvio } from './useEnvio';

// 'nueva' = agregar; un id = corregir esa variante; null = cerrada.
type Abierta = 'nueva' | string | null;

export function useVarianteProducto(companyId: string | null, ficha: FichaProducto, puedePrecios: boolean, alGuardar: () => void) {
  const [abierta, setAbierta] = useState<Abierta>(null);
  const [forma, setForma] = useState<FormaVariante>(() => formaVariante(ficha, null));
  const [intento, setIntento] = useState(false);
  const envio = useEnvio();
  const varianteId = abierta === 'nueva' ? null : abierta;
  const faltas = faltasVariante(forma, ficha.producto, varianteId);

  const abrir = (id: Abierta) => {
    setForma(formaVariante(ficha, id === 'nueva' ? null : id));
    setIntento(false);
    envio.cerrarError();
    setAbierta(id);
  };
  const guardar = () => {
    setIntento(true);
    if (!companyId || Object.keys(faltas).length > 0 || envio.enviando) return;
    const datos = aVarianteAGuardar(ficha, varianteId, forma, puedePrecios);
    void envio.enviar((clave) => guardarVariante(companyId, clave, datos)).then((ok) => {
      if (!ok) return;
      setAbierta(null);
      alGuardar();
    });
  };
  return {
    abierta, varianteId, forma, intento, faltas, enviando: envio.enviando, error: envio.error, puedePrecios,
    abrir, cerrar: () => setAbierta(null), guardar,
    cambiar: (c: Partial<FormaVariante>) => setForma((f) => ({ ...f, ...c })),
    cambiarCodigo: (presId: string, t: string) => setForma((f) => ({ ...f, codigos: { ...f.codigos, [presId]: t } })),
    cambiarPrecio: (presId: string, t: string) => setForma((f) => ({ ...f, precios: { ...f.precios, [presId]: t } })),
  };
}
