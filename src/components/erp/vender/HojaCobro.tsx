/**
 * HojaCobro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana de cobro multi-pago (Efectivo, Tarjeta,
 *            Transferencia y Mixto) con cliente visible, vuelto solo
 *            para efectivo, cuentas bancarias de /bancos y
 *            resultado «Venta V-…» en la misma ventana.
 *
 * POR QUÉ EXISTE: Parte D (docs/ERP_VENTAS.md §3 y decisión 4).
 *            Protege contra cobros fantasmas con doble Enter en efectivo
 *            exacto y bloquea tarjeta/transferencia si no hay banco.
 *            Con un cliente con nombre ofrece «Fiar» (HojaFiado.tsx, Fase 5).
 *
 * DEPENDE DE: Hoja, CampoMonto, CobroBanco, CobroMixto, BotonFiar, lib/pagosVenta.ts
 * USADO EN:   components/erp/vender/CobroVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, Banknote, CreditCard, Layers } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { cn } from '@/lib/cn';
import { escribirMonto, formatCurrency } from '@/lib/formatCurrency';
import { evaluarCobroMixto, evaluarCobroSimple, type LineaPagoMixto, type ModoCobro } from '@/lib/pagosVenta';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { armarTicketDesdeCobro, type DatosTicket80mm, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { CuentaDinero } from '@/types/facturas';
import type { ClienteVenta, PagoVentaPayload, VentaHecha } from '@/types/ventas';
import { ClienteCobro } from './ClienteCobro';
import { CobroBanco } from './CobroBanco';
import { CobroEfectivo } from './CobroEfectivo';
import { CobroListo } from './CobroListo';
import { CobroMixto } from './CobroMixto';
import { BotonFiar } from './BotonFiar';

interface HojaCobroProps {
  total: number;
  empresa: EmpresaTicket;
  resumen: ResumenPedido;
  cliente: ClienteVenta | null;
  bancos: CuentaDinero[];
  cobrando: boolean;
  error: string | null;
  onCobrar: (pagos: PagoVentaPayload[]) => Promise<VentaHecha | null>;
  // Con un cliente con nombre (no el genérico) se ofrece fiar (CobroVenta.tsx).
  onAbrirFiado: (() => void) | null;
  onCambiarCliente: (() => void) | null;
  onTerminar: () => void;
  onCerrar: () => void;
  marco: MarcoCobro;
}

// Lo que comparten las formas de terminar la venta (CobroVenta.tsx).
export interface MarcoCobro {
  titulo: string;
  // «¿Cuándo se cobra?»; null si solo hay una opción.
  momento: ReactNode;
  // Se cambió de opción: la hoja no vuelve a subir.
  sinEntrada: boolean;
  seguir?: string;
}

const MODOS: { id: ModoCobro; nombre: string; icon: typeof Banknote; requiereBanco: boolean }[] = [
  { id: 'efectivo', nombre: 'Efectivo', icon: Banknote, requiereBanco: false },
  { id: 'tarjeta', nombre: 'Tarjeta', icon: CreditCard, requiereBanco: true },
  { id: 'transferencia', nombre: 'Transferencia', icon: ArrowLeftRight, requiereBanco: true },
  { id: 'mixto', nombre: 'Mixto', icon: Layers, requiereBanco: true },
];

function SelectorModo({ modo, hayBancos, onModo }: { modo: ModoCobro; hayBancos: boolean; onModo: (m: ModoCobro) => void }) {
  return (
    <div role="tablist" aria-label="Forma de pago" className="grid grid-cols-4 overflow-hidden rounded-tile ring-1 ring-line">
      {MODOS.map((m) => {
        const Icon = m.icon;
        const activo = modo === m.id;
        return (
          <button key={m.id} type="button" role="tab" aria-selected={activo} onClick={() => onModo(m.id)}
            className={cn(
              'flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 border-l border-line px-0.5 text-[11px] transition-colors first:border-l-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:text-xs',
              activo ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'font-medium text-muted hover:bg-light hover:text-dark',
              m.requiereBanco && !hayBancos && !activo && 'opacity-55',
            )}>
            <Icon size={18} strokeWidth={1.75} aria-hidden />
            <span>{m.nombre}</span>
          </button>
        );
      })}
    </div>
  );
}

const lineasIniciales = (bancoId: string): LineaPagoMixto[] => [
  { id: 1, metodo: 'tarjeta', monto: '', cuentaId: bancoId, referencia: '' },
  { id: 2, metodo: 'efectivo', monto: '', cuentaId: '', referencia: '' },
];

const conBancoActivo = (ls: LineaPagoMixto[], bancoId: string): LineaPagoMixto[] =>
  !bancoId ? ls : ls.map((l) => (l.metodo !== 'efectivo' && !l.cuentaId ? { ...l, cuentaId: bancoId } : l));

const evaluarModo = (m: ModoCobro, tot: number, mx: LineaPagoMixto[], bs: CuentaDinero[], txt: string, cid: string, ref: string) =>
  (m === 'mixto' ? evaluarCobroMixto(tot, mx, bs.length > 0) : evaluarCobroSimple(m, tot, { efectivoTexto: txt, cuentaId: cid, referencia: ref, tieneBancos: bs.length > 0 }));

function CuerpoModo({ modo, total, bancos, texto, exactoListo, vuelto, cuentaId, referencia, mixtas,
  onTexto, onExacto, onBillete, onCuenta, onReferencia, onMixtas }: {
  modo: ModoCobro; total: number; bancos: CuentaDinero[]; texto: string; exactoListo: boolean; vuelto: number | null;
  cuentaId: string; referencia: string; mixtas: LineaPagoMixto[];
  onTexto: (t: string) => void; onExacto: () => void; onBillete: (v: string) => void;
  onCuenta: (id: string) => void; onReferencia: (r: string) => void;
  onMixtas: React.Dispatch<React.SetStateAction<LineaPagoMixto[]>>;
}) {
  if (modo === 'efectivo') {
    return <CobroEfectivo total={total} texto={texto} exactoListo={exactoListo} vuelto={vuelto} onTexto={onTexto} onExacto={onExacto} onBillete={onBillete} />;
  }
  if (modo === 'tarjeta' || modo === 'transferencia') {
    return <CobroBanco modo={modo} bancos={bancos} cuentaId={cuentaId} referencia={referencia} onCuenta={onCuenta} onReferencia={onReferencia} />;
  }
  return (
    <>
      <CobroMixto total={total} bancos={bancos} lineas={mixtas}
        onActualizar={(id, c) => onMixtas((ls) => ls.map((x) => (x.id === id ? { ...x, ...c } : x)))}
        onAgregar={() => onMixtas((ls) => [...ls, { id: Date.now(), metodo: 'transferencia', monto: '', cuentaId, referencia: '' }])}
        onQuitar={(id) => onMixtas((ls) => ls.filter((x) => x.id !== id))} />
      {(vuelto ?? 0) > 0 && (
        <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3 text-mint-dark">
          <span className="text-sm font-medium">Vuelto en efectivo</span>
          <MontoGrande monto={vuelto ?? 0} className="text-3xl" />
        </div>
      )}
    </>
  );
}

// Mientras se cobra no se puede cerrar (Esc, fondo o X): si la venta se guarda con la hoja
// cerrada, el ticket no se vacía y un segundo cobro la duplicaría.
const sinCerrar = () => undefined;

const conResultado = (venta: VentaHecha, vuelto: number, empresa: EmpresaTicket, cliente: ClienteVenta | null, resumen: ResumenPedido) => ({
  venta,
  vuelto,
  ticket: armarTicketDesdeCobro({ empresa, numero: venta.numero ?? 'Guardada', total: venta.total, anticipo: venta.anticipo, pagos: venta.pagos, vuelto, cliente, resumen }),
});

export function TotalYCliente({ total, ...cliente }: { total: number } & Parameters<typeof ClienteCobro>[0]) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-muted">Total a cobrar</span>
        <MontoGrande monto={total} className="text-3xl text-dark" />
      </div>
      <ClienteCobro {...cliente} />
    </>
  );
}

// Pegado abajo: con el teclado abierto, Cobrar sigue a la vista.
const PIE_COBRO = 'sticky -bottom-6 -mx-5 -mb-6 mt-1 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6';

export function HojaCobro({ total, empresa, resumen, cliente, bancos, cobrando, error, onCobrar, onTerminar, onCerrar, onAbrirFiado, onCambiarCliente, marco }: HojaCobroProps) {
  const [modo, setModo] = useState<ModoCobro>('efectivo');
  const [texto, setTexto] = useState('');
  const [exactoListo, setExactoListo] = useState(false);
  const [cuentaId, setCuentaId] = useState(() => bancos[0]?.id ?? '');
  const [referencia, setReferencia] = useState('');
  const [mixtas, setMixtas] = useState<LineaPagoMixto[]>(() => lineasIniciales(bancos[0]?.id ?? ''));
  const [hecha, setHecha] = useState<{ venta: VentaHecha; vuelto: number; ticket: DatosTicket80mm } | null>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const cuentaActiva = cuentaId || bancos[0]?.id || '';
  const mixtasEfectivas = conBancoActivo(mixtas, cuentaActiva);
  const evalCobro = evaluarModo(modo, total, mixtasEfectivas, bancos, texto, cuentaActiva, referencia);
  const esExacto = modo === 'efectivo' && texto.trim() === '';
  const marcarExacto = () => { setTexto(''); setExactoListo(true); window.setTimeout(() => boton.current?.focus()); };
  const cobrar = async () => {
    if (!evalCobro.ok || cobrando || hecha) return;
    if (esExacto && !exactoListo) return marcarExacto();
    const venta = await onCobrar(evalCobro.pagos);
    if (venta) setHecha(conResultado(venta, evalCobro.vuelto ?? 0, empresa, cliente, resumen));
  };
  if (hecha) return <Hoja centrada titulo="Cobro registrado" onCerrar={onTerminar}><CobroListo {...hecha} cliente={cliente} onTerminar={onTerminar} seguir={marco.seguir} /></Hoja>;
  const etiqueta = cobrando ? 'Cobrando…' : esExacto && exactoListo ? `Confirmar cobro exacto · ${formatCurrency(total)}` : `Cobrar ${formatCurrency(total)}`;
  return (
    <Hoja titulo={marco.titulo} sinEntrada={marco.sinEntrada} onCerrar={cobrando ? sinCerrar : onCerrar} onEnviar={() => void cobrar()}>
      <TotalYCliente total={total} cliente={cliente} ocupado={cobrando} onCambiar={onCambiarCliente} />
      {marco.momento}
      <SelectorModo modo={modo} hayBancos={bancos.length > 0} onModo={(m) => { setModo(m); setExactoListo(false); }} />
      {onAbrirFiado && cliente && <BotonFiar nombre={cliente.nombre} onClick={onAbrirFiado} />}
      <CuerpoModo modo={modo} total={total} bancos={bancos} texto={texto} exactoListo={exactoListo}
        vuelto={evalCobro.ok ? evalCobro.vuelto : null} cuentaId={cuentaActiva} referencia={referencia} mixtas={mixtasEfectivas}
        onTexto={(t) => { setExactoListo(false); setTexto(escribirMonto(t, texto)); }} onExacto={marcarExacto}
        onBillete={(v) => { setTexto(v); setExactoListo(false); window.setTimeout(() => boton.current?.focus()); }}
        onCuenta={setCuentaId} onReferencia={setReferencia} onMixtas={setMixtas} />
      {(evalCobro.aviso ?? error) && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">{evalCobro.aviso ?? error}</p>}
      <div className={PIE_COBRO}>
        <Button ref={boton} type="submit" size="lg" fullWidth className="text-base font-semibold" disabled={!evalCobro.ok || cobrando}>{etiqueta}</Button>
      </div>
    </Hoja>
  );
}
