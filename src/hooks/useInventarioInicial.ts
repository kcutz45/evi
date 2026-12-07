/**
 * useInventarioInicial.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El formulario de inventario inicial: dónde está la
 *            mercadería, qué productos, cuántos y a qué costo; qué le
 *            falta o conviene revisar a cada línea; y confirmarlo como
 *            un solo documento (II-000001).
 *
 * POR QUÉ EXISTE: Es lo primero que se hace al arrancar: sin existencia
 *            ni costo no se vende con margen. La clave de intento nace al
 *            abrir la pantalla: un doble toque no carga dos veces. Si hay
 *            líneas sin confirmar, el navegador avisa antes de salir.
 *
 * DEPENDE DE: services/erp/inventarioService.ts, lib/inventarioInicial.ts,
 *             hooks/useAvisoAlSalir.ts
 * USADO EN:   app/(erp)/inventario/inicial/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { aPayloadInicial, avisosLinea, faltaEnLinea, lineaNueva, subtotalLinea } from '@/lib/inventarioInicial';
import { confirmarDocumento } from '@/services/erp/inventarioService';
import type { Producto } from '@/types/catalogo';
import type { Existencia, LineaInicial } from '@/types/inventario';
import { useAvisoAlSalir } from './useAvisoAlSalir';
import { nuevoUuid } from '@/lib/uuid';

function revisar(lineas: LineaInicial[], productos: Producto[], existencias: Existencia[]) {
  const porId = new Map(productos.map((p) => [p.id, p]));
  const yaHay = new Map(existencias.map((e) => [e.producto.id, e.total]));
  const faltas = new Map<string, string | null>();
  const avisos = new Map<string, string[]>();
  lineas.forEach((l) => {
    const producto = porId.get(l.productoId);
    faltas.set(l.clave, faltaEnLinea(l, producto));
    const repetido = lineas.some((o) => o.clave !== l.clave && o.productoId === l.productoId && o.presentacionId === l.presentacionId);
    avisos.set(l.clave, producto ? avisosLinea(l, producto, yaHay.get(l.productoId) ?? 0, repetido) : []);
  });
  return { faltas, avisos, lista: lineas.length > 0 && [...faltas.values()].every((f) => f === null) };
}

export function useInventarioInicial(companyId: string | null, productos: Producto[], existencias: Existencia[], ubicacionInicial: string) {
  const [clave, setClave] = useState(() => nuevoUuid());
  const [ubicacion, setUbicacion] = useState('');
  const [lineas, setLineas] = useState<LineaInicial[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(false);
  useAvisoAlSalir(lineas.length > 0);

  // Estable: el aviso arma su temporizador con esta función.
  const cerrarError = useCallback(() => setError(null), []);
  const { faltas, avisos, lista } = revisar(lineas, productos, existencias);
  const destino = ubicacion || ubicacionInicial;

  const agregar = (p: Producto, presentacionId?: string) => setLineas((ls) => [...ls, lineaNueva(p, presentacionId)]);
  const cambiar = (claveLinea: string, cambio: Partial<LineaInicial>) =>
    setLineas((ls) => ls.map((l) => (l.clave === claveLinea ? { ...l, ...cambio } : l)));
  const quitar = (claveLinea: string) => setLineas((ls) => ls.filter((l) => l.clave !== claveLinea));
  // Primer paso: revisar. Si algo falta, se marca y no se pasa al resumen.
  const revisarTodo = () => { setIntento(true); return lista; };

  // Devuelve true si quedó guardado.
  const confirmar = async (): Promise<boolean> => {
    if (!companyId || !revisarTodo() || !destino) return false;
    setEnviando(true);
    setError(null);
    try {
      await confirmarDocumento(companyId, clave, aPayloadInicial(destino, lineas, productos));
      setLineas([]);
      setIntento(false);
      setClave(nuevoUuid());
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return {
    ubicacion: destino, setUbicacion, lineas, faltas, avisos, intento, enviando, error, cerrarError,
    total: Math.round(lineas.reduce((t, l) => t + subtotalLinea(l), 0) * 100) / 100,
    agregar, cambiar, quitar, revisarTodo, confirmar,
  };
}
