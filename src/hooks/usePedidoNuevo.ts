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
 *             hooks/useEnvio.ts, hooks/useAvisoAlSalir.ts, hooks/useSugeridosAlLlegar.ts
 * USADO EN:   app/(erp)/compras/pedidos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { aPayloadPedido, llegadaSugerida, presentacionRepetida } from '@/lib/pedidos';
import { separaIva } from '@/lib/proveedores';
import { confirmarPedido } from '@/services/erp/pedidoService';
import type { Proveedor } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { useAvisoAlSalir } from './useAvisoAlSalir';
import { useCostoPapel } from './useCostoPapel';
import { useEnvio } from './useEnvio';
import { useLineasRecepcion, type LineasRecepcion } from './useRecepcion';
import { useSugeridosAlLlegar, type Sugeridos } from './useSugeridosAlLlegar';

// 'armar' (proveedor y productos) y 'confirmar' (cuándo llega y guardar): los pasos cortos de la ronda 19.
export type PasoPedido = 'proveedor' | 'cuando' | 'productos' | 'revisar' | 'armar' | 'confirmar';
export const PASOS_PEDIDO: PasoPedido[] = ['proveedor', 'cuando', 'productos', 'revisar'];
export const PASOS_PEDIDO_CORTO: PasoPedido[] = ['armar', 'confirmar'];

const esFinalPedido = (p: PasoPedido) => p === 'revisar' || p === 'confirmar';

function faltaEnProductos(l: LineasRecepcion): string | null {
  if (l.lineas.length === 0) return 'Agregue lo que le pide: búsquelo o escanee su código.';
  if ([...l.faltas.values()].some(Boolean)) return 'Hay productos con datos pendientes: revise los marcados.';
  return presentacionRepetida(l.lineas);
}

function faltaDelPaso(paso: PasoPedido, proveedorId: string, llega: string, l: LineasRecepcion): string | null {
  if ((paso === 'proveedor' || paso === 'armar') && !proveedorId) return 'Seleccione a qué proveedor le pide.';
  if ((paso === 'cuando' || paso === 'confirmar') && (!llega || llega < hoyGT())) return 'Seleccione cuándo llega: hoy o después.';
  if (paso === 'productos' || paso === 'armar') return faltaEnProductos(l);
  return null;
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


// Con ?proveedor=ID y pasos largos se empieza en «¿Cuándo llega?»; con los cortos, en Armar.
export function usePedidoNuevo(companyId: string, datos: DatosInventario, proveedores: Proveedor[], inicial: string, sugeridos: Sugeridos = [], pasos: PasoPedido[] = PASOS_PEDIDO) {
  const inicio = inicial ? Math.max(0, pasos.indexOf('cuando')) : 0;
  const [[paso, hecho], setAvance] = useState([inicio, inicio]);
  const [marcar, setMarcar] = useState(false);
  const [notas, setNotas] = useState('');
  const quien = useProveedorPedido(proveedores, inicial), { proveedor, proveedorId, llega } = quien;
  const conIva = Boolean(proveedor) && separaIva(proveedor);
  const l = useLineasRecepcion(datos, useCostoPapel(companyId, datos.productos), true);
  const envio = useEnvio();
  useAvisoAlSalir(l.lineas.length > 0);
  const actual: PasoPedido = pasos[paso] ?? 'revisar';
  const falta = faltaDelPaso(actual, proveedorId, llega, l);
  // En Armar se esperan los costos del proveedor ya elegido (vienen de ?proveedor=).
  useSugeridosAlLlegar(actual === 'productos' || (actual === 'armar' && Boolean(proveedorId)), sugeridos, datos, l);
  const irA = (n: number) => { if (n <= hecho) { setAvance([n, hecho]); setMarcar(false); } };
  // El id del pedido guardado (la página manda a Pedidos a mandarlo), o null.
  // guardar: la compra en ruta guarda también su compra (60_compra_en_ruta.sql).
  const seguir = async (guardar: typeof confirmarPedido = confirmarPedido): Promise<string | null> => {
    if (falta) {
      setMarcar(true);
      const conFalta = l.lineas.find((x) => l.faltas.get(x.clave));
      if (conFalta) l.abrir(conFalta.clave);
      return null;
    }
    setMarcar(false);
    if (!esFinalPedido(actual)) { setAvance([paso + 1, Math.max(hecho, paso + 1)]); return null; }
    const payload = aPayloadPedido(proveedorId, llega, notas, l.lineas, datos.productos, conIva);
    let id = '';
    const ok = await envio.enviar(async (clave) => { id = await guardar(companyId, clave, payload); });
    if (!ok) return null;
    l.vaciar();
    return id;
  };
  return {
    ...l, ...envio, ...quien, pasos, paso, hecho, actual, final: esFinalPedido(actual), falta, marcar, notas, conIva, irA, seguir,
    atras: () => irA(Math.max(0, paso - 1)),
    escribirNotas: setNotas,
  };
}

export type FormaPedidoNuevo = ReturnType<typeof usePedidoNuevo>;
