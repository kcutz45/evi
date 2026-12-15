/**
 * useDesbordeDerecho.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Dice si una fila con scroll horizontal tiene más contenido
 *            a la derecha, para pintar una pista suave en el borde.
 *
 * POR QUÉ EXISTE: Las pestañas de Caja y los chips de Productos cortaban
 *            opciones sin aviso (séptima ronda, punto 37). Mide con
 *            ResizeObserver: así se actualiza también cuando cambia un
 *            contador o termina de cargar la fuente, no solo al girar.
 *
 * DEPENDE DE: react
 * USADO EN:   components/erp/caja/turno/BarraPestanasCaja.tsx, PanelVentasCaja.tsx,
 *             components/erp/productos/FiltrosProductos.tsx,
 *             components/erp/compras/pedidos/SemanaPedidos.tsx,
 *             components/erp/reportes/LibroCompras.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';

// Margen para no mostrar la pista por un píxel de redondeo.
const TOLERANCIA_PX = 2;

export function useDesbordeDerecho(ref: RefObject<HTMLElement>, clave: unknown = null) {
  const [hayMas, setHayMas] = useState(false);
  const revisar = useCallback(() => {
    const el = ref.current;
    setHayMas(Boolean(el && el.scrollLeft + el.clientWidth < el.scrollWidth - TOLERANCIA_PX));
  }, [ref]);
  useEffect(() => {
    const el = ref.current;
    revisar();
    if (!el) return;
    // Se miran la fila y cada opción: si una crece (un contador nuevo), cambia el ancho total.
    const observador = new ResizeObserver(revisar);
    observador.observe(el);
    Array.from(el.children).forEach((hijo) => observador.observe(hijo));
    return () => observador.disconnect();
  }, [ref, revisar, clave]);
  return { hayMas, revisar };
}
