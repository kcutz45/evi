/**
 * useSugeridosCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las sugerencias del proveedor elegido, agrupadas, y el panel que las explica: abierto o cerrado.
 *
 * POR QUÉ EXISTE: Se ven en el ticket (computadora) y sobre los productos (teléfono), con un solo panel.
 *
 * DEPENDE DE: lib/sugeridosCompra.ts, useSugerenciasProveedor, useRegularesProveedor
 * USADO EN:   components/erp/compras/comprar/PasoPuntoCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { porReponer, unirSugeridos, type Sugerido } from '@/lib/sugeridosCompra';
import type { Producto } from '@/types/catalogo';
import type { DatosInventario } from '@/types/inventario';
import type { RegularesProveedor } from './useRegularesProveedor';
import type { SugerenciasProveedor } from './useSugerenciasProveedor';

interface Entrada {
  proveedorId: string;
  datos: DatosInventario;
  sugerencias: SugerenciasProveedor;
  regulares: RegularesProveedor;
  puestos: ReadonlySet<string>;
  onAgregar: (p: Producto, presentacionId?: string, cantidad?: number) => void;
}

// Escribiendo o escaneando no se interrumpe.
const estaEscribiendo = () => document.activeElement instanceof HTMLInputElement && document.activeElement.value !== '';

export function useSugeridosCompra({ proveedorId, datos, sugerencias, regulares, puestos, onAgregar }: Entrada) {
  const [abierto, setAbierto] = useState(false);
  const ofrecido = useRef('');
  const cargando = sugerencias.isLoading || regulares.isLoading;
  const existencia = new Map(datos.existencias.map((e) => [e.producto.id, e]));
  const lista = proveedorId ? unirSugeridos(sugerencias.error ? [] : sugerencias.todas, regulares.items, existencia) : [];
  const reponer = lista.filter(porReponer);
  const ofrecer = !cargando && reponer.length > 0;
  // Al elegir proveedor se abre solo, una vez, si hay algo por reponer.
  useEffect(() => {
    if (!ofrecer || ofrecido.current === proveedorId) return;
    ofrecido.current = proveedorId;
    if (puestos.size === 0 && !estaEscribiendo()) setAbierto(true);
  }, [ofrecer, proveedorId, puestos]);
  return {
    abierto, cargando, lista, reponer, existencia, puestos, habituales: lista.filter((s) => !porReponer(s)),
    abrir: () => setAbierto(true), cerrar: () => setAbierto(false),
    agregar: (s: Sugerido) => { if (s.urgente) sugerencias.agregar([s.item]); else onAgregar(s.item.producto, s.item.presentacionId, Math.max(1, s.reponer)); },
  };
}

export type SugeridosDeCompra = ReturnType<typeof useSugeridosCompra>;
