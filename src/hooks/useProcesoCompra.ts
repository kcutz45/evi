/**
 * useProcesoCompra.ts
 *
 * PROPÓSITO:  Llevar el panel que acompaña al guardar una compra, un pedido o una
 *             recepción: procesando → listo con su resumen.
 * POR QUÉ EXISTE: Al guardar se borra el carrito; el resumen se copia antes para poder
 *             mostrarlo al terminar. Si falla, el panel se cierra y queda el formulario.
 * DEPENDE DE: react
 * USADO EN:   compras/comprar/FlujoComprar.tsx, app/(erp)/compras/recibir/page.tsx
 */
'use client';

import { useState } from 'react';

export interface ResumenProceso {
  // Qué se guarda: «Compra», «Pedido», «Recepción».
  tipo: 'compra' | 'ruta' | 'pedido' | 'recepcion';
  proveedor: string;
  // null: no se muestra (quien revisa no ve montos sueltos).
  total: number | null;
  renglones: [etiqueta: string, valor: string][];
}

export interface AccionProceso { texto: string; href: string }

export interface ProcesoCompra { fase: 'guardando' | 'listo'; resumen: ResumenProceso; acciones: AccionProceso[] }

export function useProcesoCompra() {
  const [proceso, setProceso] = useState<ProcesoCompra | null>(null);
  // guardar devuelve a dónde ir después, o null si no se pudo.
  const correr = async (resumen: ResumenProceso, guardar: () => Promise<AccionProceso[] | null>) => {
    setProceso({ fase: 'guardando', resumen, acciones: [] });
    const acciones = await guardar();
    setProceso(acciones ? { fase: 'listo', resumen, acciones } : null);
  };
  return { proceso, correr };
}
