/**
 * usePedidoNuevo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El asistente para armar un pedido, paso a paso: a quién,
 *            cuándo llega, qué le pedís (con bonificaciones en el mismo
 *            ticket) y revisar antes de guardar (PE-000001).
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso D. Mismo orden y mismas
 *            filas que al recibir (useLineasRecepcion), así la tienda
 *            no aprende dos formas. La fecha sale de los días del
 *            proveedor (paso A) y el precio, del último costo. Desde
 *            «Qué comprar» llega con productos y cantidades ya anotados.
 *
 * DEPENDE DE: hooks/useRecepcion.ts, lib/pedidos.ts, services/erp/pedidoService.ts,
 *             hooks/useEnvio.ts, hooks/useAvisoAlSalir.ts
 * USADO EN:   app/(erp)/compras/pedidos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { aPayloadPedido, llegadaSugerida, presentacionRepetida } from '@/lib/pedidos';
import { lineaRecepcion } from '@/lib/recepcion';
import { separaIva } from '@/lib/proveedores';
import { confirmarPedido } from '@/services/erp/pedidoService';
import type { Proveedor } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { useAvisoAlSalir } from './useAvisoAlSalir';
import { useCostoPapel } from './useCostoPapel';
import { useEnvio } from './useEnvio';
import { useLineasRecepcion, type LineasRecepcion } from './useRecepcion';

export type PasoPedido = 'proveedor' | 'cuando' | 'productos' | 'revisar';
export const PASOS_PEDIDO: PasoPedido[] = ['proveedor', 'cuando', 'productos', 'revisar'];

function faltaDelPaso(paso: PasoPedido, proveedorId: string, llega: string, l: LineasRecepcion): string | null {
  if (paso === 'proveedor' && !proveedorId) return 'Elegí a qué proveedor le pedís.';
  if (paso === 'cuando' && (!llega || llega < hoyGT())) return 'Elegí cuándo llega: hoy o después.';
  if (paso !== 'productos') return null;
  if (l.lineas.length === 0) return 'Agregá lo que le pedís: buscalo o escaneá su código.';
  if ([...l.faltas.values()].some(Boolean)) return 'Hay productos con datos pendientes: revisá los marcados.';
  return presentacionRepetida(l.lineas);
}

// A quién y cuándo. Otro proveedor: otra fecha sugerida y otro IVA; lo anotado se queda.
function useProveedorPedido(proveedores: Proveedor[], inicial: string) {
  const [proveedorId, setProveedorId] = useState(inicial);
  // null = la fecha sugerida por el proveedor; texto = la que eligió la persona.
  const [fecha, setFecha] = useState<string | null>(null);
  const proveedor = proveedores.find((p) => p.id === proveedorId);
  return {
    proveedor, proveedorId, llega: fecha ?? llegadaSugerida(proveedor, hoyGT()), elegirFecha: setFecha,
    elegirProveedor: (id: string) => { setProveedorId(id); setFecha(null); },
  };
}

// Las líneas que manda «Qué comprar», en la presentación más grande y con el costo de la última vez.
function lineasSugeridas(datos: DatosInventario, sugeridos: { id: string; cantidad: number }[], papel: Map<string, number>) {
  const existencia = new Map(datos.existencias.map((e) => [e.producto.id, e]));
  return sugeridos.flatMap(({ id, cantidad }) => {
    const p = datos.productos.find((x) => x.id === id);
    return p ? [{ ...lineaRecepcion(p, existencia.get(id), papel.get(id)), cantidad: String(cantidad) }] : [];
  });
}

// Se anotan al llegar a «Productos», con el costo del último comprobante.
function useSugeridosEnPedido(enProductos: boolean, sugeridos: { id: string; cantidad: number }[],
  datos: DatosInventario, l: LineasRecepcion) {
  const puestos = useRef(false);
  useEffect(() => {
    if (!enProductos || puestos.current || sugeridos.length === 0 || datos.productos.length === 0) return;
    puestos.current = true;
    if (l.lineas.length === 0) l.cargar(lineasSugeridas(datos, sugeridos, l.papel));
  }, [enProductos, sugeridos, datos, l]);
}

type Sugeridos = { id: string; cantidad: number }[];

// Con ?proveedor=ID se empieza en «¿Cuándo llega?».
export function usePedidoNuevo(companyId: string, datos: DatosInventario, proveedores: Proveedor[], inicial: string, sugeridos: Sugeridos = []) {
  const [paso, setPaso] = useState(inicial ? 1 : 0);
  const [hecho, setHecho] = useState(inicial ? 1 : 0);
  const [marcar, setMarcar] = useState(false);
  const [notas, setNotas] = useState('');
  const quien = useProveedorPedido(proveedores, inicial), { proveedor, proveedorId, llega } = quien;
  const conIva = Boolean(proveedor) && separaIva(proveedor);
  const l = useLineasRecepcion(datos, useCostoPapel(companyId, datos.productos), true);
  const envio = useEnvio();
  useAvisoAlSalir(l.lineas.length > 0);
  const actual: PasoPedido = PASOS_PEDIDO[paso] ?? 'revisar';
  const falta = faltaDelPaso(actual, proveedorId, llega, l);
  useSugeridosEnPedido(actual === 'productos', sugeridos, datos, l);
  const irA = (n: number) => { if (n <= hecho) { setPaso(n); setMarcar(false); } };
  // El id del pedido guardado (la página manda a Pedidos a mandarlo), o null.
  const seguir = async (): Promise<string | null> => {
    if (falta) {
      setMarcar(true);
      const conFalta = l.lineas.find((x) => l.faltas.get(x.clave));
      if (conFalta) l.abrir(conFalta.clave);
      return null;
    }
    setMarcar(false);
    if (actual !== 'revisar') {
      setPaso(paso + 1);
      setHecho(Math.max(hecho, paso + 1));
      return null;
    }
    const payload = aPayloadPedido(proveedorId, llega, notas, l.lineas, datos.productos, conIva);
    let id = '';
    const ok = await envio.enviar(async (clave) => { id = await confirmarPedido(companyId, clave, payload); });
    if (!ok) return null;
    l.vaciar();
    return id;
  };
  return {
    ...l, ...envio, ...quien, paso, hecho, actual, falta, marcar, notas, conIva, irA, seguir,
    atras: () => irA(Math.max(0, paso - 1)),
    escribirNotas: setNotas,
  };
}

export type FormaPedidoNuevo = ReturnType<typeof usePedidoNuevo>;
