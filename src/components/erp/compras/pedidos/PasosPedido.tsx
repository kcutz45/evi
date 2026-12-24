/**
 * PasosPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pasos propios del pedido: cuándo llega (con atajos y
 *            la fecha que sale de los días del proveedor) y revisar todo
 *            antes de guardar.
 *
 * POR QUÉ EXISTE: El proveedor y los productos se eligen igual que al
 *            recibir (mismos componentes); la fecha y el resumen son del
 *            pedido. Solo pinta: el estado vive en hooks/usePedidoNuevo.ts.
 *
 * DEPENDE DE: ../recepcion/PasosFinRecepcion.tsx, lib/calendarioPedidos.ts
 * USADO EN:   components/erp/compras/pedidos/AsistentePedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CalendarCheck, Copy, NotebookPen, Truck } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { FormaPedidoNuevo } from '@/hooks/usePedidoNuevo';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { cn } from '@/lib/cn';
import { resumenPedido, sumarDias, textoDia, TEXTO_FORMA } from '@/lib/calendarioPedidos';
import { hoyGT } from '@/lib/dates';
import { llegadaSugerida } from '@/lib/pedidos';
import { pedidosAbiertosDe } from '@/lib/repetidos';
import type { Pedido } from '@/types/pedidos';
import type { DatosInventario } from '@/types/inventario';
import { AvisoAgotadosRevisar } from '../sugerencias/AvisoAgotadosRevisar';
import { FilaResumen, Total } from '../recepcion/PasosFinRecepcion';
import { Titulo } from '../recepcion/PasosInicioRecepcion';

interface PasoProps {
  forma: FormaPedidoNuevo;
}

// Hoy, mañana y la que toca según sus días (sin repetir).
function atajos(forma: FormaPedidoNuevo) {
  const hoy = hoyGT();
  const sugerida = llegadaSugerida(forma.proveedor, hoy);
  const lista = [
    { fecha: sugerida, texto: `Según sus días · ${textoDia(sugerida)}` },
    { fecha: hoy, texto: 'Hoy' },
    { fecha: sumarDias(hoy, 1), texto: 'Mañana' },
  ];
  return lista.filter((a, i) => lista.findIndex((b) => b.fecha === a.fecha) === i);
}

// Ya hay un pedido abierto con él: quizá ya se le pidió (no bloquea).
function YaPedido({ abiertos }: { abiertos: Pedido[] }) {
  if (abiertos.length === 0) return null;
  return (
    <p role="alert" className="flex gap-2 rounded-tile bg-gold-soft px-4 py-3 text-sm font-medium text-gold-ink ring-1 ring-gold">
      <Copy size={18} className="mt-0.5 flex-none" aria-hidden />
      <span>
        Ya tenés {abiertos.length === 1 ? 'un pedido abierto' : `${abiertos.length} pedidos abiertos`} con este proveedor:{' '}
        {abiertos.map((x) => `${x.numero} (llega el ${textoDia(x.llega)})`).join(', ')}. Si es para lo mismo, no lo pidas dos veces.
      </span>
    </p>
  );
}

export function PasoCuandoPedido({ forma, abiertos }: PasoProps & { abiertos: Pedido[] }) {
  const p = forma.proveedor;
  return (
    <div className="flex flex-col gap-4">
      <Titulo titulo="¿Cuándo llega?" ayuda="Así sale en «Por llegar» y avisa si se atrasa." />
      {p && (
        <p className="flex items-center gap-3 rounded-tile bg-primary-soft px-4 py-3 text-sm font-medium text-primary">
          <Truck size={20} className="flex-none" aria-hidden />
          <span><b>{p.nombre}</b> · {TEXTO_FORMA[p.pedido.forma].nombre} · {resumenPedido(p.pedido)}</span>
        </p>
      )}
      {p && <YaPedido abiertos={pedidosAbiertosDe(abiertos, p.id)} />}
      <div role="radiogroup" aria-label="Atajos de fecha" className="flex flex-wrap gap-2">
        {atajos(forma).map((a) => (
          <button key={a.fecha} type="button" role="radio" aria-checked={forma.llega === a.fecha} onClick={() => forma.elegirFecha(a.fecha)}
            className={cn('inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ring-1 transition-colors',
              forma.llega === a.fecha ? 'bg-primary text-white ring-primary' : 'bg-surface ring-line hover:ring-dark')}>
            <CalendarCheck size={16} aria-hidden /> {a.texto}
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Input label="Otra fecha" type="date" min={hoyGT()} value={forma.llega} onChange={(e) => forma.elegirFecha(e.target.value)} />
        <Input label="Nota para el pedido (opcional)" icon={<NotebookPen size={18} aria-hidden />} value={forma.notas}
          onChange={(e) => forma.escribirNotas(e.target.value)} placeholder="Ej. que traiga la Coca de vidrio" />
      </div>
    </div>
  );
}

export function PasoRevisarPedido({ forma, datos, sugerencias }: PasoProps & { datos: DatosInventario; sugerencias?: SugerenciasProveedor }) {
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const avisos = [...forma.avisos.values()].flat();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Revisá y guardá</h2>
        <p className="text-sm font-normal text-muted">
          Le pedís a <b className="text-dark">{forma.proveedor?.nombre}</b>; llega el <b className="text-dark">{textoDia(forma.llega)}</b>.
          Al guardarlo te dejamos el mensaje listo para mandárselo por WhatsApp.
        </p>
      </div>
      <ul className="divide-y divide-line rounded-tile ring-1 ring-line">
        {forma.lineas.map((l) => <FilaResumen key={l.clave} l={l} porId={porId} />)}
      </ul>
      <Total forma={forma} />
      <AvisoAgotadosRevisar sugerencias={sugerencias} />
      {forma.notas.trim() && <p className="rounded-tile bg-light px-4 py-2.5 text-sm font-normal">Nota: «{forma.notas.trim()}»</p>}
      {avisos.length > 0 && <p className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">Revisá: {avisos.join(' ')}</p>}
    </div>
  );
}
