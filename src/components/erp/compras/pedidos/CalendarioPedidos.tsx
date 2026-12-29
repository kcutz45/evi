/**
 * CalendarioPedidos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Pedidos: arriba la cabecera con el día en una
 *            frase y sus números; la semana con ‹ ›; lo de hoy (con
 *            acción) junto a los pedidos por llegar; y los proveedores sin
 *            día fijo.
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, pasos A y D. La semana va justo
 *            debajo de la cabecera: abajo quedaba fuera de vista (pedido
 *            del usuario, diciembre 2026).
 *            Solo pinta; los datos vienen de hooks/useCalendarioPedidos.ts
 *            y hooks/usePedidos.ts.
 *
 * DEPENDE DE: ./ResumenPedidos.tsx, ./HoyPedidos.tsx, ./ListaPedidos.tsx,
 *             ./SemanaPedidos.tsx, lib/calendarioPedidos.ts, lib/routes.ts
 * USADO EN:   app/(erp)/compras/pedidos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, CalendarClock, ChevronLeft, ChevronRight, Truck } from 'lucide-react';
import Link from 'next/link';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { VacioErp } from '@/components/erp/VacioErp';
import type { useCalendarioPedidos } from '@/hooks/useCalendarioPedidos';
import type { usePedidosArmados } from '@/hooks/usePedidoArmado';
import type { usePedidos } from '@/hooks/usePedidos';
import { resumenPedido, textoSemana, TEXTO_FORMA } from '@/lib/calendarioPedidos';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';
import { HoyPedidos } from './HoyPedidos';
import { ListaPedidos } from './ListaPedidos';
import { PedidosArmados } from './PedidosArmados';
import { ResumenPedidos } from './ResumenPedidos';
import { SemanaPedidos } from './SemanaPedidos';

type Calendario = ReturnType<typeof useCalendarioPedidos>;

interface CalendarioPedidosProps {
  c: Calendario;
  p: ReturnType<typeof usePedidos>;
  armados: ReturnType<typeof usePedidosArmados>;
  puedeEditar: boolean;
  puedePedir: boolean;
  puedeRecibir: boolean;
  onEditar: (p: Proveedor) => void;
  onCerrar: (pedido: Pedido) => void;
  onMandar: (pedido: Pedido) => void;
}

const FLECHA = 'grid size-11 flex-none place-items-center rounded-tile bg-surface ring-1 ring-line hover:bg-light lg:size-9';

function SinDias({ proveedores, puedeEditar, onEditar }: { proveedores: Proveedor[]; puedeEditar: boolean; onEditar: (p: Proveedor) => void }) {
  if (proveedores.length === 0) return null;
  return (
    <section aria-labelledby="sin-dias" className="flex flex-col gap-2.5 rounded-card bg-gold-soft p-3 ring-1 ring-gold md:p-4">
      <div className="text-gold-ink">
        <h2 id="sin-dias" className="font-semibold">{proveedores.length === 1 ? '1 proveedor' : `${proveedores.length} proveedores`} sin día fijo</h2>
        <p className="text-sm font-normal">No salen en el calendario. Asigne el día de visita, de pedido o de compra.</p>
      </div>
      <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {proveedores.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-tile bg-surface p-3 ring-1 ring-line">
            <div className="min-w-[10rem] flex-1">
              <p className="font-semibold">{p.nombre}</p>
              <p className="text-xs font-normal text-muted">{TEXTO_FORMA[p.pedido.forma].nombre} · {resumenPedido(p.pedido)}</p>
            </div>
            {puedeEditar && (
              <button type="button" onClick={() => onEditar(p)} className="min-h-11 rounded-tile bg-fuerte px-3 text-xs font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-8 lg:min-h-0">
                Poner días
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Semana({ c }: { c: Calendario }) {
  return (
    <section aria-labelledby="semana" className="flex flex-col gap-2.5 rounded-sheet bg-surface p-3 shadow-card ring-1 ring-line md:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="semana" className="min-w-0 flex-1 text-base font-semibold leading-tight md:text-lg">Semana {textoSemana(c.lunes)}</h2>
        {!c.esEstaSemana && <button type="button" onClick={c.estaSemana} className="min-h-11 rounded-tile px-3 text-xs font-medium ring-1 ring-line hover:bg-light lg:h-9 lg:min-h-0">Esta semana</button>}
        <button type="button" onClick={c.anterior} aria-label="Semana anterior" className={FLECHA}><ChevronLeft size={18} aria-hidden /></button>
        <button type="button" onClick={c.siguiente} aria-label="Semana siguiente" className={FLECHA}><ChevronRight size={18} aria-hidden /></button>
      </div>
      <SemanaPedidos key={c.lunes} dias={c.semana} hoy={c.hoy} />
    </section>
  );
}

function Cuerpo(props: CalendarioPedidosProps) {
  const { c, p } = props;
  if (c.isLoading && c.proveedores.length === 0) return <EsqueletoLista />;
  if (c.error) return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-semibold text-gold-ink">{c.error}</p>;
  if (c.proveedores.length === 0) {
    return <VacioErp Icon={Truck} mensaje="No hay proveedores registrados. Agréguelos en Proveedores." />;
  }
  const numeros = {
    hoy: c.hoy, pedir: c.deHoy.filter((e) => e.tipo === 'pedir').length, llegan: c.deHoy.filter((e) => e.tipo === 'llega').length,
    porLlegar: p.abiertos.length, atrasados: p.atrasados,
  };
  return (
    <>
      <ResumenPedidos n={numeros} puedePedir={props.puedePedir} />
      <PedidosArmados a={props.armados} />
      <Semana c={c} />
      <div className="grid grid-cols-1 items-stretch gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <HoyPedidos eventos={c.deHoy} abiertos={p.abiertos} atrasados={p.atrasados} puedePedir={props.puedePedir} puedeRecibir={props.puedeRecibir} />
        <ListaPedidos p={p} puedePedir={props.puedePedir} puedeRecibir={props.puedeRecibir} onCerrar={props.onCerrar} onMandar={props.onMandar} />
      </div>
      <SinDias proveedores={c.sinDias} puedeEditar={props.puedeEditar} onEditar={props.onEditar} />
      <p className="text-xs font-normal text-muted">Para cambiar los días de un proveedor, edítelo desde Compras → Proveedores.</p>
    </>
  );
}

// Mientras carga, si falla o sin proveedores, la cabecera no tiene números que mostrar.
function Titulo() {
  return (
    <header>
      <Link href={RUTA_COMPRAS} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-dark lg:min-h-0"><ArrowLeft size={14} aria-hidden /> Compras</Link>
      <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight"><CalendarClock size={24} aria-hidden /> Pedidos</h1>
    </header>
  );
}

export function CalendarioPedidos(props: CalendarioPedidosProps) {
  const { c } = props;
  const sinCabecera = (c.isLoading && c.proveedores.length === 0) || Boolean(c.error) || c.proveedores.length === 0;
  return (
    <div className="flex flex-col gap-3.5">
      {sinCabecera && <Titulo />}
      <Cuerpo {...props} />
    </div>
  );
}
