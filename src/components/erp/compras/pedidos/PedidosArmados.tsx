/**
 * PedidosArmados.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pedidos que se están armando y no se han enviado: continuar o descartar.
 *
 * POR QUÉ EXISTE: El pedido con visitador se arma por partes y lo puede seguir otra persona, en otro teléfono.
 *
 * DEPENDE DE: hooks/usePedidoArmado.ts, lib/pedidoArmado.ts
 * USADO EN:   CalendarioPedidos
 * ---------------------------------------------------------------
 */
'use client';

import { ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CifraTabla } from '@/components/erp/CifraTabla';
import type { usePedidosArmados } from '@/hooks/usePedidoArmado';
import { cn } from '@/lib/cn';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { detalleArmado, totalArmado } from '@/lib/pedidoArmado';
import { rutaContinuarPedido } from '@/lib/routes';
import type { PedidoArmado } from '@/types/pedidoArmado';

type Armados = ReturnType<typeof usePedidosArmados>;

const BOTON = 'inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-tile px-3 text-xs font-semibold transition lg:h-8 lg:min-h-0';

function Fila({ p, enviando, onDescartar }: { p: PedidoArmado; enviando: boolean; onDescartar: () => void }) {
  const [seguro, setSeguro] = useState(false);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-2.5 md:grid-cols-[minmax(0,1fr)_7rem_auto]">
      <div className="min-w-0">
        <p className="break-words text-sm font-semibold leading-tight">{p.proveedor}</p>
        <p className="break-words text-xs text-muted">{detalleArmado(p)}</p>
        <p className="break-words text-xs text-muted">{['Guardado', diaDeMarcaGT(p.cambiado).toLowerCase(), horaGT(p.cambiado), p.por && `· ${p.por}`].filter(Boolean).join(' ')}</p>
      </div>
      <span className="text-sm font-semibold"><CifraTabla monto={totalArmado(p)} /></span>
      <div className="col-span-2 flex justify-end gap-2 md:col-span-1">
        <button type="button" disabled={enviando} onClick={() => (seguro ? onDescartar() : setSeguro(true))} onBlur={() => setSeguro(false)}
          className={cn(BOTON, 'disabled:opacity-60', seguro ? 'bg-gold-soft text-gold-ink ring-1 ring-gold' : 'text-muted ring-1 ring-line hover:text-dark')}>
          {seguro ? 'Sí, descartar' : 'Descartar'}
        </button>
        <Link href={rutaContinuarPedido(p.id)} className={cn(BOTON, 'bg-primary text-white hover:opacity-90')}>Continuar</Link>
      </div>
    </li>
  );
}

export function PedidosArmados({ a }: { a: Armados }) {
  if (a.lista.length === 0) return null;
  return (
    <section aria-labelledby="sin-enviar" className="flex flex-col gap-1 rounded-sheet bg-surface p-3 shadow-card ring-1 ring-line md:p-4">
      <h2 id="sin-enviar" className="flex items-center gap-2 text-lg font-semibold"><ClipboardList size={20} className="text-primary dark:text-dark" aria-hidden /> Sin enviar</h2>
      <ul className="divide-y divide-line">
        {a.lista.map((p) => <Fila key={p.id} p={p} enviando={a.enviando} onDescartar={() => { void a.descartar(p.id); }} />)}
      </ul>
    </section>
  );
}
