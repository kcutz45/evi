/**
 * HojaDespues.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Cobrar después»: se entrega y se imprime ahora, y la venta queda
 *            por recaudar en Caja.
 *
 * POR QUÉ EXISTE: El dueño (28-dic-2026): «a veces imprimo primero y después me dan
 *            el dinero». Sin cliente se anota a quién se le entregó.
 *
 * DEPENDE DE: HojaCobro (TotalYCliente, MarcoCobro), CobroListo, lib/ticketImpresion.ts
 * USADO EN:   components/erp/vender/CobroVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { esConsumidorFinal } from '@/lib/clientesVenta';
import { formatCurrency } from '@/lib/formatCurrency';
import { MAX_NOTA_PEDIDO } from '@/lib/pedidosCliente';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { armarTicketDesdeCobro, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { ClienteVenta, VentaHecha } from '@/types/ventas';
import { CobroListo } from './CobroListo';
import { TotalYCliente, type MarcoCobro } from './HojaCobro';

interface HojaDespuesProps {
  total: number;
  cliente: ClienteVenta | null;
  empresa: EmpresaTicket;
  resumen: ResumenPedido;
  guardando: boolean;
  error: string | null;
  marco: MarcoCobro;
  onGuardar: (nota: string) => Promise<VentaHecha | null>;
  onCambiarCliente: (() => void) | null;
  onTerminar: () => void;
  onCerrar: () => void;
}

const sinCerrar = () => undefined;

export function HojaDespues(p: HojaDespuesProps) {
  const [nota, setNota] = useState('');
  const [falta, setFalta] = useState(false);
  const [hecha, setHecha] = useState<VentaHecha | null>(null);
  const sinCliente = esConsumidorFinal(p.cliente);
  const limpia = nota.trim();
  const guardar = async () => {
    if (p.guardando || hecha) return;
    if (sinCliente && limpia.length < 2) return setFalta(true);
    setHecha(await p.onGuardar(limpia));
  };
  if (hecha) {
    const ticket = armarTicketDesdeCobro({ empresa: p.empresa, numero: hecha.numero ?? 'Guardada', total: hecha.total, pagos: [], vuelto: 0,
      cliente: p.cliente, resumen: p.resumen, anticipo: hecha.anticipo, porRecaudar: { monto: p.total, nota: limpia || null } });
    return (
      <Hoja centrada titulo="Queda por recaudar" onCerrar={p.onTerminar}>
        <CobroListo venta={hecha} vuelto={0} cliente={p.cliente} ticket={ticket} porRecaudar={p.total} onTerminar={p.onTerminar} seguir={p.marco.seguir} />
      </Hoja>
    );
  }
  return (
    <Hoja titulo={p.marco.titulo} sinEntrada={p.marco.sinEntrada} onCerrar={p.guardando ? sinCerrar : p.onCerrar} onEnviar={() => void guardar()}>
      <TotalYCliente total={p.total} cliente={p.cliente} ocupado={p.guardando} onCambiar={p.onCambiarCliente} />
      {p.marco.momento}
      <Input label={sinCliente ? '¿A quién se le entrega?' : 'Nota (opcional)'} placeholder="Ej. Don Luis, del taller" value={nota} maxLength={MAX_NOTA_PEDIDO}
        autoFocus autoComplete="off" error={falta ? 'Escriba a quién se le entrega o elija un cliente.' : undefined}
        onChange={(e) => { setFalta(false); setNota(e.target.value); }} />
      <p className="text-sm text-muted">La mercadería sale ahora. El dinero no se cuenta en su caja hasta que lo reciba.</p>
      {p.error && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">{p.error}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button type="submit" size="lg" fullWidth className="text-base font-semibold" disabled={p.guardando}>
          {p.guardando ? 'Guardando…' : `Entregar y cobrar después · ${formatCurrency(p.total)}`}
        </Button>
      </div>
    </Hoja>
  );
}
