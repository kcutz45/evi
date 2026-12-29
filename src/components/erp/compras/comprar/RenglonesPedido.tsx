/**
 * RenglonesPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Al confirmar un pedido: cuándo llega, qué visitador lo toma y cuándo se paga.
 *
 * POR QUÉ EXISTE: Lo acordado con el visitador se usa después al enviar, al recibir y en Créditos activos.
 *
 * DEPENDE DE: TarjetaRevision, EditorPagoConfirmar, hooks/useAcuerdoPedido.ts
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
'use client';

import { CalendarClock, Truck, UserRound } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { AcuerdoEnCurso } from '@/hooks/useAcuerdoPedido';
import { textoDia, textoDiaLargo } from '@/lib/calendarioPedidos';
import { cn } from '@/lib/cn';
import { pagoSugerido, textoPago } from '@/lib/pedidoArmado';
import { detalleVisitador } from '@/lib/visitadores';
import type { Proveedor } from '@/types/compras';
import { EditorFechaPedido } from './EditorPagoConfirmar';
import { TarjetaRevision } from './TarjetaRevision';

export interface DatosPedidoConfirmar {
  llega: string;
  notas: string;
  onFecha: (f: string) => void;
  onNotas: (n: string) => void;
  // Sin 63_pedido_visitador.sql no se ofrece.
  acuerdo?: AcuerdoEnCurso;
}

const conMayuscula = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const opcion = (activa: boolean) => cn('min-h-11 rounded-tile px-3.5 py-2 text-left text-sm font-semibold ring-1 transition-colors lg:min-h-9',
  activa ? 'bg-primary-soft text-primary ring-primary' : 'bg-light text-dark ring-line hover:ring-dark');

function EditorVisitador({ a, onListo }: { a: AcuerdoEnCurso; onListo: () => void }) {
  const elegir = (id: string | null) => { a.elegirVisitador(id); onListo(); };
  return (
    <div role="radiogroup" aria-label="Visitador" className="flex flex-wrap gap-2">
      {a.visitadores.map((v) => (
        <button key={v.id} type="button" role="radio" aria-checked={a.visitadorId === v.id} onClick={() => elegir(v.id)} className={opcion(a.visitadorId === v.id)}>
          {v.nombre}{detalleVisitador(v) && <span className="block text-xs font-normal opacity-80">{detalleVisitador(v)}</span>}
        </button>
      ))}
      <button type="button" role="radio" aria-checked={a.visitadorId === null} onClick={() => elegir(null)} className={opcion(a.visitadorId === null)}>Sin visitador</button>
    </div>
  );
}

function EditorFechaPago({ a, proveedor, llega }: { a: AcuerdoEnCurso; proveedor: Proveedor | undefined; llega: string }) {
  const sugerida = pagoSugerido(proveedor, llega);
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Cuándo se paga" className="flex flex-wrap gap-2">
        <button type="button" role="radio" aria-checked={a.paga === null} onClick={() => a.elegirPaga(null)} className={opcion(a.paga === null)}>Al recibir</button>
        {sugerida && (
          <button type="button" role="radio" aria-checked={a.paga === sugerida} onClick={() => a.elegirPaga(sugerida)} className={opcion(a.paga === sugerida)}>
            {proveedor?.diasCredito} días después · {textoDia(sugerida)}
          </button>
        )}
      </div>
      <Input label="Otra fecha" type="date" min={llega} value={a.paga ?? ''} onChange={(e) => a.elegirPaga(e.target.value || null)}
        hint="Al recibir, la compra se registra a crédito con esta fecha." />
    </div>
  );
}

export type SeccionPedido = 'fecha' | 'visitador' | 'fechaPago';

interface RenglonesPedidoProps {
  pedido: DatosPedidoConfirmar;
  proveedor: Proveedor | undefined;
  abierto: string | null;
  onAlternar: (k: SeccionPedido) => void;
  recibe?: string;
}

export function RenglonesPedido({ pedido, proveedor, abierto, onAlternar, recibe }: RenglonesPedidoProps) {
  const a = pedido.acuerdo;
  const detallesEntrega: [string, string][] = [
    ...(recibe ? [['Registra', recibe] as [string, string]] : []),
    ...(pedido.notas.trim() ? [['Nota', pedido.notas.trim()] as [string, string]] : []),
  ];
  return (
    <>
      <TarjetaRevision Icon={Truck} titulo="Fecha de entrega" valor={conMayuscula(textoDiaLargo(pedido.llega))} detalles={detallesEntrega} abierto={abierto === 'fecha'} onAlternar={() => onAlternar('fecha')}>
        <EditorFechaPedido proveedor={proveedor} llega={pedido.llega} notas={pedido.notas} onFecha={pedido.onFecha} onNotas={pedido.onNotas} />
      </TarjetaRevision>
      {a && a.visitadores.length > 0 && (
        <TarjetaRevision Icon={UserRound} titulo="Visitador" valor={a.visitador ?? 'Sin visitador'} abierto={abierto === 'visitador'} onAlternar={() => onAlternar('visitador')}>
          <EditorVisitador a={a} onListo={() => onAlternar('visitador')} />
        </TarjetaRevision>
      )}
      {a && (
        <TarjetaRevision Icon={CalendarClock} titulo="Fecha de pago" valor={conMayuscula(textoPago(a.paga))} abierto={abierto === 'fechaPago'} onAlternar={() => onAlternar('fechaPago')}>
          <EditorFechaPago a={a} proveedor={proveedor} llega={pedido.llega} />
        </TarjetaRevision>
      )}
    </>
  );
}
