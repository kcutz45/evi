/**
 * CobroVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Terminar una venta: pregunta «¿Cuándo se cobra?» (ahora, después
 *            o como pedido) y abre la hoja que toca. Con un cliente con
 *            nombre ofrece también darle crédito.
 *
 * POR QUÉ EXISTE: El dueño (28-dic-2026) pidió que el sistema pregunte en qué momento
 *            se cobra. La entrega de un pedido usa la misma hoja, sin «Pedido».
 *
 * DEPENDE DE: HojaCobro, HojaDespues, HojaPedido, HojaFiado, Segmentado
 * USADO EN:   components/erp/vender/VentanasVenta.tsx, pedidosCliente/HojaEntregar.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { PedidoHecho } from '@/hooks/useCobroVenta';
import { esConsumidorFinal } from '@/lib/clientesVenta';
import type { PedidoValido } from '@/lib/pedidosCliente';
import type { ResumenPedido } from '@/lib/resumenVenta';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import type { CuentaDinero } from '@/types/facturas';
import type { ClienteVenta, PagoVentaPayload, ResultadoFiado, VentaHecha } from '@/types/ventas';
import { Segmentado } from '../Segmentado';
import { HojaCobro, type MarcoCobro } from './HojaCobro';
import { HojaDespues } from './HojaDespues';
import { HojaFiado } from './HojaFiado';
import { HojaPedido } from './HojaPedido';

export type MomentoCobro = 'ahora' | 'despues' | 'pedido';

interface CobroVentaProps {
  titulo: string;
  total: number;
  empresa: EmpresaTicket;
  resumen: ResumenPedido;
  cliente: ClienteVenta | null;
  bancos: CuentaDinero[];
  cobrando: boolean;
  error: string | null;
  // Lo guarda quien abre: elegir al cliente cierra esta hoja y al volver sigue en lo mismo.
  momento: MomentoCobro;
  onMomento: (m: MomentoCobro) => void;
  onCobrar: (pagos: PagoVentaPayload[]) => Promise<VentaHecha | null>;
  onFiar: (inicial: number) => Promise<ResultadoFiado | null>;
  sigueEnEspera: () => boolean;
  // null: esa opción no se ofrece.
  onPorRecaudar: ((nota: string) => Promise<VentaHecha | null>) | null;
  onPedir: ((d: PedidoValido) => Promise<PedidoHecho | null>) | null;
  onCambiarCliente: (() => void) | null;
  onTerminar: () => void;
  onCerrar: () => void;
  seguir?: string;
}

function marcoDe(p: CobroVentaProps, sinEntrada: boolean, elegir: (m: MomentoCobro) => void): MarcoCobro {
  const opciones: { valor: MomentoCobro; texto: string }[] = [
    { valor: 'ahora', texto: 'Ahora' },
    ...(p.onPorRecaudar ? [{ valor: 'despues' as const, texto: 'Después' }] : []),
    ...(p.onPedir ? [{ valor: 'pedido' as const, texto: 'Pedido' }] : []),
  ];
  const momento = opciones.length < 2 ? null : (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-medium text-dark">¿Cuándo se cobra?</span>
      <Segmentado etiqueta="¿Cuándo se cobra?" opciones={opciones} valor={p.momento} onCambiar={elegir} />
    </div>
  );
  return { titulo: p.titulo, sinEntrada, seguir: p.seguir, momento };
}

export function CobroVenta(p: CobroVentaProps) {
  const [fiando, setFiando] = useState(false);
  const [cambio, setCambio] = useState(false);
  const { cliente, total, empresa, resumen, error, onCerrar, onTerminar, onCambiarCliente } = p;
  const marco = marcoDe(p, cambio, (m) => { if (p.cobrando) return; setCambio(true); p.onMomento(m); });
  const comun = { total, empresa, resumen, error, onCerrar, onTerminar, onCambiarCliente, marco };
  if (fiando && cliente) {
    return <HojaFiado total={total} cliente={cliente} empresa={empresa} resumen={resumen} cobrando={p.cobrando} error={error}
      onFiar={p.onFiar} sigueEnEspera={p.sigueEnEspera} onTerminar={onTerminar} seguir={p.seguir} onVolver={() => setFiando(false)} />;
  }
  if (p.momento === 'despues' && p.onPorRecaudar) return <HojaDespues {...comun} cliente={cliente} guardando={p.cobrando} onGuardar={p.onPorRecaudar} />;
  if (p.momento === 'pedido' && p.onPedir) return <HojaPedido {...comun} cliente={cliente} bancos={p.bancos} guardando={p.cobrando} onPedir={p.onPedir} />;
  const puedeFiar = cliente !== null && !esConsumidorFinal(cliente) && total > 0;
  return <HojaCobro {...comun} cliente={cliente} bancos={p.bancos} cobrando={p.cobrando} onCobrar={p.onCobrar} onAbrirFiado={puedeFiar ? () => setFiando(true) : null} />;
}
