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
 *            Desde un pedido (30_pedidos.sql) llega con el proveedor y lo
 *            que falta ya puestos, y empieza en «¿Dónde la guardás?».
 *
 * DEPENDE DE: lib/recepcion.ts, lib/recepcionPedido.ts, services/erp/compraService.ts,
 *             hooks/useEnvio.ts, hooks/useAvisoAlSalir.ts
 * USADO EN:   app/(erp)/compras/recibir/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { aPayloadRecepcion, avisosRecepcion, bonificacionNueva, costoSugerido, faltaEnRecepcion, lineaRecepcion, totalRecepcion } from '@/lib/recepcion';
import { agregarAlLado, agregarSabor, sumarSiYaEsta } from '@/lib/carritoCompra';
import { nuevoUuid } from '@/lib/uuid';
import { separaIva } from '@/lib/proveedores';
import { esPasoFinal, faltaDelPasoRecepcion, pasoInicialDesdePedido, PASOS_RECEPCION } from '@/lib/pasosCompra';
import { lineasDesdePedido } from '@/lib/recepcionPedido';
import { confirmarRecepcion, ultimaUbicacionRecepcion } from '@/services/erp/compraService';
import type { Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion, PasoRecepcion, Proveedor } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { useAsyncData } from './useAsyncData';
import { useAvisoAlSalir } from './useAvisoAlSalir';
import { useCostoPapel } from './useCostoPapel';
import { useEnvio } from './useEnvio';

// Las listas de pasos viven en lib/pasosCompra.ts; se reexportan para las páginas que ya las usan.
export { PASOS_ARMAR_CONFIRMAR, PASOS_COMPRA_DIRECTA, PASOS_LLEGO_TODO, PASOS_RECEPCION } from '@/lib/pasosCompra';

// papel: producto → último costo por unidad base como venía en el comprobante (hooks/useCostoPapel.ts).
// pedir: las mismas líneas sirven para el pedido (hooks/usePedidoNuevo.ts).
export function useLineasRecepcion(datos: DatosInventario, papel: Map<string, number>, pedir = false) {
  const [lineas, setLineas] = useState<LineaRecepcion[]>([]);
  // La línea abierta; las demás se ven como ticket. La recién agregada se abre.
  const [abierta, setAbierta] = useState<string | null>(null);
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const existencia = new Map(datos.existencias.map((e) => [e.producto.id, e]));
  const faltas = new Map(lineas.map((l) => [l.clave, faltaEnRecepcion(l, porId, pedir)]));
  const avisos = new Map(lineas.map((l) => {
    const p = porId.get(l.productoId);
    return [l.clave, p ? avisosRecepcion(l, p, existencia.get(l.productoId), papel.get(l.productoId)) : []];
  }));
  // Escribir el costo lo fija; cambiar la presentación recalcula el sugerido.
  const ajustar = (l: LineaRecepcion, cambio: Partial<LineaRecepcion>): LineaRecepcion => {
    const nueva = { ...l, ...cambio, costoAuto: cambio.costo !== undefined ? false : l.costoAuto };
    const p = porId.get(l.productoId);
    if (!cambio.presentacionId || !nueva.costoAuto || !p) return nueva;
    return { ...nueva, costo: costoSugerido(p, cambio.presentacionId, existencia.get(l.productoId), papel.get(l.productoId)) };
  };
  return {
    lineas, faltas, avisos, abierta, papel, abrir: setAbierta, total: totalRecepcion(lineas), vaciar: () => setLineas([]), cargar: setLineas,
    // costo: el que se anotó al crear el producto en la compra directa («Producto nuevo»).
    agregar: (p: Producto, presentacionId?: string, costo?: string) => {
      const base = lineaRecepcion(p, existencia.get(p.id), papel.get(p.id), presentacionId);
      const nueva = costo ? { ...base, costo, costoAuto: false } : base;
      setLineas((ls) => [nueva, ...ls]);
      setAbierta(nueva.clave);
    },
    // Como en un carrito: entra con cantidad 1 (o la sugerida) y solo se abre si falta algo que elegir.
    alCarrito: (p: Producto, presentacionId?: string, cantidad = 1) => {
      const nueva = { ...lineaRecepcion(p, existencia.get(p.id), papel.get(p.id), presentacionId), cantidad: String(cantidad) };
      const sumadas = sumarSiYaEsta(lineas, p, nueva);
      setLineas((ls) => sumarSiYaEsta(ls, p, nueva) ?? [nueva, ...ls]);
      setAbierta(!sumadas && faltaEnRecepcion(nueva, porId, pedir) ? nueva.clave : null);
    },
    // Del mismo producto, también en otra presentación: 2 cajas y 5 sueltas.
    otraPresentacion: (clave: string, presentacionId: string) =>
      setLineas((ls) => agregarAlLado(ls, clave, porId, (p) => lineaRecepcion(p, existencia.get(p.id), papel.get(p.id), presentacionId))),
    otroSabor: (clave: string) => { const nueva = nuevoUuid(); setLineas((ls) => agregarSabor(ls, clave, nueva)); setAbierta(nueva); },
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
    agregarBonificacion: (clave: string, p: Producto, presentacionId?: string, varianteId?: string) =>
      enLinea(clave, (bs) => [...bs, bonificacionNueva(p, presentacionId, varianteId)]),
    cambiarBonificacion: (clave: string, claveB: string, cambio: Partial<Bonificacion>) =>
      enLinea(clave, (bs) => bs.map((b) => (b.clave === claveB ? { ...b, ...cambio } : b))),
    quitarBonificacion: (clave: string, claveB: string) => enLinea(clave, (bs) => bs.filter((b) => b.clave !== claveB)),
  };
}

export type LineasRecepcion = ReturnType<typeof useLineasRecepcion>;
// Lo que necesitan las filas y el paso de productos, al recibir o al pedir.
export type FormaLineas = LineasRecepcion & { marcar: boolean; conIva: boolean };

const faltaDelPaso = (paso: PasoRecepcion, proveedorId: string, ubicacionId: string, l: LineasRecepcion) =>
  faltaDelPasoRecepcion(paso, { proveedorId, ubicacionId, hayLineas: l.lineas.length > 0, hayFaltas: [...l.faltas.values()].some(Boolean) });

// La ubicación que se propone: la elegida, si no la de la última compra (si sigue existiendo), si no la única.
export function useUbicacion(companyId: string, datos: DatosInventario) {
  const [elegida, setElegida] = useState('');
  const ultima = useAsyncData(() => ultimaUbicacionRecepcion(companyId).catch(() => null), null, companyId).data;
  const existe = (id: string | null) => Boolean(id) && datos.ubicaciones.some((u) => u.id === id);
  const unica = datos.ubicaciones.length === 1 ? datos.ubicaciones[0]?.id ?? '' : '';
  return { ubicacionId: elegida || (existe(ultima) ? ultima ?? '' : unica), elegirUbicacion: setElegida };
}

// Un costo muy distinto al de siempre o que no deja ganancia: antes de guardar
// hay que decir que está bien (se reinicia si algún costo cambia después).
function useConfirmarCostos(l: LineasRecepcion) {
  const [costosOk, setCostosOk] = useState(false);
  const firma = l.lineas.map((x) => `${x.clave}:${x.costo}:${x.presentacionId}`).join('|');
  useEffect(() => setCostosOk(false), [firma]);
  const hayAvisos = [...l.avisos.values()].some((a) => a.length > 0);
  return {
    costosOk, hayAvisos, confirmarCostos: setCostosOk,
    faltaCostos: hayAvisos && !costosOk ? 'Revise los costos marcados en dorado y confirme que están bien.' : null,
  };
}

// Con pedido: proveedor y líneas puestos una sola vez, cuando ya hay productos y proveedores.
type IniciarPedido = (proveedorId: string, lineas: LineaRecepcion[]) => void;

function useDesdePedido(pedido: Pedido | null, datos: DatosInventario, proveedores: Proveedor[], iniciar: IniciarPedido) {
  const hecho = useRef(false);
  const listo = Boolean(pedido) && datos.productos.length > 0 && proveedores.length > 0;
  useEffect(() => {
    if (!pedido || !listo || hecho.current) return;
    hecho.current = true;
    const conIva = separaIva(proveedores.find((p) => p.id === pedido.proveedorId));
    iniciar(pedido.proveedorId, lineasDesdePedido(pedido, datos.productos, datos.existencias, conIva));
  }, [listo, pedido, proveedores, datos, iniciar]);
}

// proveedorInicial: el que manda la Recomendación de compras (?proveedor=ID).
// pasos: PASOS_COMPRA_DIRECTA en Nueva compra (lo que falta en «pago» lo revisa la página).
export function useRecepcion(companyId: string, datos: DatosInventario, proveedores: Proveedor[], pedido: Pedido | null = null, proveedorInicial = '', pasos: PasoRecepcion[] = PASOS_RECEPCION) {
  const [paso, setPaso] = useState(0);
  const [hecho, setHecho] = useState(0);
  const [marcar, setMarcar] = useState(false);
  const [proveedorId, setProveedorId] = useState(proveedorInicial);
  const { ubicacionId, elegirUbicacion } = useUbicacion(companyId, datos);
  const conIva = separaIva(proveedores.find((p) => p.id === proveedorId));
  const l = useLineasRecepcion(datos, useCostoPapel(companyId, datos.productos));
  // Desde un pedido se salta el proveedor: «¿Dónde la guardás?» con pasos largos; Armar o Confirmar con los cortos.
  const inicioPedido = pasoInicialDesdePedido(pasos);
  useDesdePedido(pedido, datos, proveedores, (prov, lineas) => { setProveedorId(prov); l.cargar(lineas); setPaso(inicioPedido); setHecho(inicioPedido); });
  const envio = useEnvio();
  useAvisoAlSalir(l.lineas.length > 0);
  const actual: PasoRecepcion = pasos[paso] ?? 'revisar';
  const costos = useConfirmarCostos(l);
  const falta = faltaDelPaso(actual, proveedorId, ubicacionId, l) ?? (esPasoFinal(actual) ? costos.faltaCostos : null);

  const irA = (n: number) => { if (n <= hecho) { setPaso(n); setMarcar(false); } };
  // El id de la recepción guardada (la página manda a Compras o, en compra directa, a registrar el pago); si no, null.
  const seguir = async (): Promise<string | null> => {
    if (falta) {
      setMarcar(true);
      // Abre la primera línea a la que le falta algo, para corregirla ahí.
      const conFalta = l.lineas.find((x) => l.faltas.get(x.clave));
      if (conFalta) l.abrir(conFalta.clave);
      return null;
    }
    setMarcar(false);
    if (!esPasoFinal(actual)) {
      setPaso(paso + 1);
      setHecho(Math.max(hecho, paso + 1));
      return null;
    }
    let id: string | null = null;
    const payload = aPayloadRecepcion(proveedorId, ubicacionId, l.lineas, datos.productos, conIva, pedido?.proveedorId === proveedorId ? pedido.id : null);
    if (await envio.enviar(async (clave) => { id = await confirmarRecepcion(companyId, clave, payload); })) l.vaciar(); else id = null;
    return id;
  };
  return {
    // final: el paso que guarda («Revisar» o «Confirmar»); el botón dice «Guardar».
    ...l, ...envio, ...costos, pasos, paso, hecho, actual, final: esPasoFinal(actual), falta, marcar, proveedorId, ubicacionId, irA, seguir, conIva, pedido,
    atras: () => irA(Math.max(0, paso - 1)),
    elegirProveedor: setProveedorId, elegirUbicacion,
  };
}

export type FormaRecepcion = ReturnType<typeof useRecepcion>;
