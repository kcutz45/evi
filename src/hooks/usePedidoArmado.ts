/**
 * usePedidoArmado.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pedidos que se están armando: la lista, y guardar o continuar el que está en pantalla.
 *
 * POR QUÉ EXISTE: El pedido con visitador se arma por partes y lo puede seguir otra persona.
 *
 * DEPENDE DE: services/erp/pedidoArmadoService.ts, lib/pedidoArmado.ts, hooks/usePedidoNuevo.ts
 * USADO EN:   components/erp/compras/comprar/FlujoPedido.tsx, app/(erp)/compras/pedidos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { aPayloadArmado } from '@/lib/pedidoArmado';
import { nuevoUuid } from '@/lib/uuid';
import { descartarArmado, guardarArmado, listarArmados } from '@/services/erp/pedidoArmadoService';
import type { PedidoArmado } from '@/types/pedidoArmado';
import type { AcuerdoEnCurso } from './useAcuerdoPedido';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';
import type { FormaPedidoNuevo } from './usePedidoNuevo';

const NINGUNO: PedidoArmado[] = [];

// puede false: su rol no hace pedidos. disponible false: la base todavía no lo tiene.
export function usePedidosArmados(companyId: string | null, puede = true) {
  const activo = companyId !== null && puede;
  const carga = useAsyncData<PedidoArmado[] | null>(() => (activo ? listarArmados(companyId) : Promise.resolve(null)), null, `${companyId ?? ''}|${puede}`);
  const envio = useEnvio();
  const descartar = async (id: string) => {
    if (companyId && await envio.enviar(() => descartarArmado(companyId, id))) carga.recargar();
  };
  return {
    lista: carga.data ?? NINGUNO, disponible: carga.data !== null, isLoading: carga.isLoading, recargar: carga.recargar, descartar,
    enviando: envio.enviando, error: envio.error ?? carga.error, cerrarError: envio.cerrarError,
  };
}

interface Continuar {
  // El que se abrió desde Pedidos (?armado=ID).
  armadoId: string | null;
  // Las líneas ya vienen del otro tipo de compra: no se vuelven a poner.
  conLineas: boolean;
  productos: ReadonlySet<string>;
}

export function usePedidoArmado(companyId: string, forma: FormaPedidoNuevo, acuerdo: AcuerdoEnCurso, { armadoId, conLineas, productos }: Continuar) {
  const { lista, disponible, isLoading } = usePedidosArmados(companyId);
  const envio = useEnvio();
  // El mismo en los reintentos: así no queda guardado dos veces.
  const [idNuevo] = useState(nuevoUuid);
  const [abierto, setAbierto] = useState<PedidoArmado | null>(null);
  const puesto = useRef(false);
  const elegido = lista.find((x) => x.id === armadoId);
  const listo = productos.size > 0 && elegido !== undefined;
  useEffect(() => {
    if (!listo || !elegido || puesto.current) return;
    puesto.current = true;
    setAbierto(elegido);
    if (conLineas) return;
    forma.elegirProveedor(elegido.proveedorId);
    if (elegido.llega && elegido.llega >= hoyGT()) forma.elegirFecha(elegido.llega);
    forma.escribirNotas(elegido.notas);
    forma.cargar(elegido.lineas.filter((l) => productos.has(l.productoId)));
    acuerdo.poner({ proveedorId: elegido.proveedorId, visitadorId: elegido.visitadorId, paga: elegido.paga });
  }, [listo, elegido, conLineas, productos, forma, acuerdo]);
  // true = quedó guardado para seguir después.
  const guardar = () => envio.enviar(() => guardarArmado(companyId, aPayloadArmado({
    id: abierto?.id ?? idNuevo, version: abierto?.version ?? 0, proveedorId: forma.proveedorId, visitadorId: acuerdo.visitadorId,
    llega: forma.llega, paga: acuerdo.paga, notas: forma.notas, lineas: forma.lineas,
  })));
  return {
    disponible, abierto, guardar, enviando: envio.enviando, error: envio.error, cerrarError: envio.cerrarError,
    // Se abrió con un enlace viejo: otra persona ya lo envió o lo descartó.
    yaNoEsta: armadoId !== null && disponible && !isLoading && !elegido && !abierto,
    otro: lista.find((x) => x.proveedorId === forma.proveedorId && x.id !== abierto?.id && x.id !== armadoId) ?? null,
  };
}

export type PedidoEnCurso = ReturnType<typeof usePedidoArmado>;
