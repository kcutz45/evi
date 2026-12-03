/**
 * useEtiquetas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La cola de etiquetas por imprimir: agregar presentaciones,
 *            cambiar cantidades, formato del papel, precio sí o no,
 *            generar un código interno y mandar a imprimir.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta. Al imprimir se registra en
 *            labels (quién y cuántas) y luego se abre el diálogo de
 *            impresión del navegador.
 *
 * DEPENDE DE: services/erp/codigoService.ts, lib/constants.ts
 * USADO EN:   app/(erp)/productos/etiquetas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { MAX_ETIQUETAS } from '@/lib/constants';
import { agregarCodigo, registrarEtiquetas } from '@/services/erp/codigoService';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { FormatoEtiqueta, ItemEtiqueta } from '@/types/etiquetas';

export function itemDe(producto: Producto, p: PresentacionProducto): ItemEtiqueta | null {
  const codigo = p.codigosDetalle[0];
  if (!codigo) return null;
  return {
    barcodeId: codigo.id, productoId: producto.id, producto: producto.nombre, presentacion: p.nombre,
    codigo: codigo.codigo, precio: p.precio, cantidad: 1,
  };
}

const limitar = (n: number) => Math.max(1, Math.min(MAX_ETIQUETAS, Math.round(n) || 1));

// Si ya está en la cola, suma una más en vez de repetir la fila.
function sumarACola(cola: ItemEtiqueta[], items: ItemEtiqueta[]): ItemEtiqueta[] {
  return items.reduce((acc, it) => (
    acc.some((x) => x.barcodeId === it.barcodeId)
      ? acc.map((x) => (x.barcodeId === it.barcodeId ? { ...x, cantidad: limitar(x.cantidad + 1) } : x))
      : [...acc, it]
  ), cola);
}

export function useEtiquetas(companyId: string | null, onCodigoNuevo: () => void) {
  const [cola, setCola] = useState<ItemEtiqueta[]>([]);
  const [formato, setFormato] = useState<FormatoEtiqueta>('termica');
  const [conPrecio, setConPrecio] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const agregar = (items: ItemEtiqueta[]) => setCola((c) => sumarACola(c, items));
  const cambiarCantidad = (barcodeId: string, cantidad: number) => setCola((c) => c.map((x) => (
    x.barcodeId === barcodeId ? { ...x, cantidad: limitar(cantidad) } : x
  )));
  // Estable: el aviso arma su temporizador con esta función.
  const cerrarError = useCallback(() => setError(null), []);
  const quitar = (barcodeId: string) => setCola((c) => c.filter((x) => x.barcodeId !== barcodeId));

  const trabajar = async (tarea: (id: string) => Promise<void>) => {
    if (!companyId) return;
    setEnviando(true);
    setError(null);
    try {
      await tarea(companyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo.');
    } finally {
      setEnviando(false);
    }
  };

  const generarCodigo = (presentacionId: string) => trabajar(async (id) => {
    await agregarCodigo(id, presentacionId, null);
    onCodigoNuevo();
  });

  // Primero queda registrado; después se abre el diálogo de impresión.
  const imprimir = () => trabajar(async (id) => {
    await registrarEtiquetas(id, cola.map((x) => ({ barcodeId: x.barcodeId, cantidad: x.cantidad })));
    window.print();
  });

  return {
    cola, formato, conPrecio, enviando, error, total: cola.reduce((t, x) => t + x.cantidad, 0),
    agregar, cambiarCantidad, quitar, vaciar: () => setCola([]), cerrarError, setFormato, setConPrecio, generarCodigo, imprimir,
  };
}
