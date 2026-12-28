/**
 * HojaPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Pedido»: aparta lo del ticket para un cliente y una fecha, con
 *            anticipo opcional.
 *
 * POR QUÉ EXISTE: El dueño (28-dic-2026) pidió vender «como tipo pedido»; al tomarlo
 *            la mercadería se aparta y el precio queda fijo.
 *
 * DEPENDE DE: HojaCobro (TotalYCliente, MarcoCobro), AnticipoPedido, PedidoListo, lib/pedidosCliente.ts
 * USADO EN:   components/erp/vender/CobroVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import type { PedidoHecho } from '@/hooks/useCobroVenta';
import { esConsumidorFinal } from '@/lib/clientesVenta';
import { hoyGT } from '@/lib/dates';
import { formaPedidoNuevo, MAX_NOTA_PEDIDO, ultimaEntrega, validarPedido, type PedidoValido } from '@/lib/pedidosCliente';
import type { ResumenPedido } from '@/lib/resumenVenta';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import type { CuentaDinero } from '@/types/facturas';
import type { ClienteVenta } from '@/types/ventas';
import { AnticipoPedido } from './AnticipoPedido';
import { TotalYCliente, type MarcoCobro } from './HojaCobro';
import { PedidoListo } from './PedidoListo';

interface HojaPedidoProps {
  total: number;
  cliente: ClienteVenta | null;
  empresa: EmpresaTicket;
  resumen: ResumenPedido;
  bancos: CuentaDinero[];
  guardando: boolean;
  error: string | null;
  marco: MarcoCobro;
  onPedir: (d: PedidoValido) => Promise<PedidoHecho | null>;
  onCambiarCliente: (() => void) | null;
  onTerminar: () => void;
  onCerrar: () => void;
}

const sinCerrar = () => undefined;

// Lo que impide guardarlo todavía, dicho antes de que lo diga la base.
function impedimento(p: HojaPedidoProps): string | null {
  if (p.resumen.items.some((i) => i.tipo === 'combo')) return 'Los pedidos todavía no llevan combos. Quite el combo del ticket o cóbrelo ahora.';
  return esConsumidorFinal(p.cliente) ? 'Elija al cliente del pedido.' : null;
}

export function HojaPedido(p: HojaPedidoProps) {
  const [f, setF] = useState(() => formaPedidoNuevo());
  const [aviso, setAviso] = useState<string | null>(null);
  const [hecho, setHecho] = useState<PedidoHecho | null>(null);
  const cambiar = (x: Partial<typeof f>) => { setAviso(null); setF((v) => ({ ...v, ...x })); };
  const guardar = async () => {
    if (p.guardando || hecho) return;
    const no = impedimento(p);
    if (no || !p.cliente) return setAviso(no);
    const v = validarPedido(p.cliente.id, p.total, f);
    if (!v.ok) return setAviso(v.error);
    setHecho(await p.onPedir(v.datos));
  };
  if (hecho && p.cliente) return <PedidoListo pedido={hecho} cliente={p.cliente} empresa={p.empresa} resumen={p.resumen} onTerminar={p.onTerminar} />;
  const mensaje = aviso ?? p.error;
  return (
    <Hoja titulo={p.marco.titulo} sinEntrada={p.marco.sinEntrada} onCerrar={p.guardando ? sinCerrar : p.onCerrar} onEnviar={() => void guardar()}>
      <TotalYCliente total={p.total} cliente={p.cliente} ocupado={p.guardando} onCambiar={p.onCambiarCliente} elegir="Elegir cliente" />
      {p.marco.momento}
      <Input type="date" label="Fecha de entrega" value={f.entrega} min={hoyGT()} max={ultimaEntrega()} onChange={(e) => cambiar({ entrega: e.target.value })} />
      <Input label="Nota (opcional)" placeholder="Ej. Llega a las 3" value={f.nota} maxLength={MAX_NOTA_PEDIDO} autoComplete="off" onChange={(e) => cambiar({ nota: e.target.value })} />
      <AnticipoPedido anticipo={f.anticipo} cuentas={p.bancos} onCambiar={(anticipo) => cambiar({ anticipo })} />
      {mensaje && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">{mensaje}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button type="submit" size="lg" fullWidth className="text-base font-semibold" disabled={p.guardando}>{p.guardando ? 'Guardando…' : 'Apartar pedido'}</Button>
      </div>
    </Hoja>
  );
}
