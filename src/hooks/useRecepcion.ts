/**
 * useRecepcion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El asistente para recibir mercadería: quién la trajo, dónde
 *            se guarda, qué llegó (cuánto y a qué costo) y revisar antes
 *            de guardar la recepción (R-000001).
 *
 * POR QUÉ EXISTE: Mismo orden que el de ajustes y mermas, que la tienda
 *            ya conoce. Cada paso dice qué le falta antes de seguir; al
 *            guardar, la base mete el inventario con su costo en un solo
 *            paso. Si hay líneas sin guardar, el navegador avisa al salir.
 *
 * DEPENDE DE: lib/recepcion.ts, services/erp/compraService.ts,
 *             hooks/useEnvio.ts, hooks/useAvisoAlSalir.ts
 * USADO EN:   app/(erp)/compras/recibir/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { aPayloadRecepcion, avisosRecepcion, bonificacionNueva, costoSugerido, faltaEnRecepcion, lineaRecepcion, totalRecepcion } from '@/lib/recepcion';
import { separaIva } from '@/lib/proveedores';
import { confirmarRecepcion } from '@/services/erp/compraService';
import type { Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion, PasoRecepcion, Proveedor } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { useAvisoAlSalir } from './useAvisoAlSalir';
import { useEnvio } from './useEnvio';

export const PASOS_RECEPCION: PasoRecepcion[] = ['proveedor', 'donde', 'productos', 'revisar'];

// conIva: el proveedor es régimen general y el papel trae el costo con IVA.
function useLineas(datos: DatosInventario, conIva: boolean) {
  const [lineas, setLineas] = useState<LineaRecepcion[]>([]);
  // La línea abierta; las demás se ven como ticket. La recién agregada se abre.
  const [abierta, setAbierta] = useState<string | null>(null);
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const existencia = new Map(datos.existencias.map((e) => [e.producto.id, e]));
  const faltas = new Map(lineas.map((l) => [l.clave, faltaEnRecepcion(l, porId)]));
  const avisos = new Map(lineas.map((l) => {
    const p = porId.get(l.productoId);
    return [l.clave, p ? avisosRecepcion(l, p, existencia.get(l.productoId), conIva) : []];
  }));
  // Escribir el costo lo fija; cambiar la presentación recalcula el sugerido.
  const ajustar = (l: LineaRecepcion, cambio: Partial<LineaRecepcion>): LineaRecepcion => {
    const nueva = { ...l, ...cambio, costoAuto: cambio.costo !== undefined ? false : l.costoAuto };
    const p = porId.get(l.productoId);
    if (!cambio.presentacionId || !nueva.costoAuto || !p) return nueva;
    return { ...nueva, costo: costoSugerido(p, cambio.presentacionId, existencia.get(l.productoId), conIva) };
  };
  return {
    lineas, faltas, avisos, abierta, abrir: setAbierta, total: totalRecepcion(lineas), vaciar: () => setLineas([]),
    agregar: (p: Producto, presentacionId?: string) => {
      const nueva = lineaRecepcion(p, existencia.get(p.id), conIva, presentacionId);
      setLineas((ls) => [nueva, ...ls]);
      setAbierta(nueva.clave);
    },
    cambiar: (clave: string, cambio: Partial<LineaRecepcion>) => setLineas((ls) => ls.map((l) => (l.clave === clave ? ajustar(l, cambio) : l))),
    quitar: (clave: string) => setLineas((ls) => ls.filter((l) => l.clave !== clave)),
    ...accionesBonificacion(setLineas),
  };
}

type Fijar = (f: (ls: LineaRecepcion[]) => LineaRecepcion[]) => void;

// Lo que vino gratis colgado de cada línea: agregar, cambiar y quitar.
function accionesBonificacion(setLineas: Fijar) {
  const enLinea = (clave: string, f: (bs: Bonificacion[]) => Bonificacion[]) =>
    setLineas((ls) => ls.map((l) => (l.clave === clave ? { ...l, bonificaciones: f(l.bonificaciones) } : l)));
  return {
    agregarBonificacion: (clave: string, p: Producto, presentacionId?: string) => enLinea(clave, (bs) => [...bs, bonificacionNueva(p, presentacionId)]),
    cambiarBonificacion: (clave: string, claveB: string, cambio: Partial<Bonificacion>) =>
      enLinea(clave, (bs) => bs.map((b) => (b.clave === claveB ? { ...b, ...cambio } : b))),
    quitarBonificacion: (clave: string, claveB: string) => enLinea(clave, (bs) => bs.filter((b) => b.clave !== claveB)),
  };
}

function faltaDelPaso(paso: PasoRecepcion, proveedorId: string, ubicacionId: string, l: ReturnType<typeof useLineas>): string | null {
  if (paso === 'proveedor' && !proveedorId) return 'Elegí quién te trajo la mercadería.';
  if (paso === 'donde' && !ubicacionId) return 'Elegí dónde la vas a guardar.';
  if (paso !== 'productos') return null;
  if (l.lineas.length === 0) return 'Agregá lo que llegó: buscalo o escaneá su código.';
  return [...l.faltas.values()].some(Boolean) ? 'Hay productos con datos pendientes: revisá los marcados.' : null;
}

export function useRecepcion(companyId: string, datos: DatosInventario, proveedores: Proveedor[]) {
  const [paso, setPaso] = useState(0);
  const [hecho, setHecho] = useState(0);
  const [marcar, setMarcar] = useState(false);
  const [proveedorId, setProveedorId] = useState('');
  const [ubicacionId, setUbicacionId] = useState('');
  const conIva = separaIva(proveedores.find((p) => p.id === proveedorId));
  const l = useLineas(datos, conIva);
  const envio = useEnvio();
  useAvisoAlSalir(l.lineas.length > 0);
  const actual: PasoRecepcion = PASOS_RECEPCION[paso] ?? 'revisar';
  const falta = faltaDelPaso(actual, proveedorId, ubicacionId, l);

  const irA = (n: number) => { if (n <= hecho) { setPaso(n); setMarcar(false); } };
  // true = quedó guardada (la página manda a Compras).
  const seguir = async (): Promise<boolean> => {
    if (falta) {
      setMarcar(true);
      // Abre la primera línea a la que le falta algo, para corregirla ahí.
      const conFalta = l.lineas.find((x) => l.faltas.get(x.clave));
      if (conFalta) l.abrir(conFalta.clave);
      return false;
    }
    setMarcar(false);
    if (actual !== 'revisar') {
      setPaso(paso + 1);
      setHecho(Math.max(hecho, paso + 1));
      return false;
    }
    const ok = await envio.enviar((clave) => confirmarRecepcion(companyId, clave, aPayloadRecepcion(proveedorId, ubicacionId, l.lineas, datos.productos, conIva)));
    if (ok) l.vaciar();
    return ok;
  };
  return {
    ...l, ...envio, paso, hecho, actual, falta, marcar, proveedorId, ubicacionId, irA, seguir, conIva,
    atras: () => irA(Math.max(0, paso - 1)),
    elegirProveedor: setProveedorId, elegirUbicacion: setUbicacionId,
  };
}

export type FormaRecepcion = ReturnType<typeof useRecepcion>;
