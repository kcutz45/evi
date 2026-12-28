/**
 * usePedirCliente.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Al entrar el primer producto de una venta, abre la ventana «¿Quién compra?».
 *
 * POR QUÉ EXISTE: El dueño (28-dic-2026) espera que la ventana salte sola; en el panel lateral
 *            pasaba inadvertida. Una sola vez por venta y nunca si ya hay cliente.
 *
 * DEPENDE DE: React
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';

export function usePedirCliente(piezas: number, hayCliente: boolean, abrir: () => void) {
  const antes = useRef(piezas);
  const alAbrir = useRef(abrir);
  alAbrir.current = abrir;
  useEffect(() => {
    if (antes.current === 0 && piezas > 0 && !hayCliente) alAbrir.current();
    antes.current = piezas;
  }, [piezas, hayCliente]);
}
