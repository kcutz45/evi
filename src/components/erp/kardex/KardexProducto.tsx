/**
 * KardexProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo de inventario dentro de la ficha del producto: los
 *            botones Ajuste / Merma / Traslado, el módulo desplegable de
 *            movimientos (cada uno se abre y lleva al ticket) y los lotes
 *            agrupados, el que vence primero arriba.
 *
 * POR QUÉ EXISTE: Antes el Kardex era otra pantalla (/inventario/[id])
 *            sin precios, y la ficha no tenía movimientos. El cliente
 *            pidió (17-dic-2026) un solo lugar para todo el artículo.
 *            Solo pinta: los datos vienen de hooks/useKardex.ts.
 *
 * DEPENDE DE: kardex/FilaKardex.tsx, lib/lotes.ts, lib/movimientoInventario.ts
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
import { ChevronDown, History, Layers } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { hoyGT } from '@/lib/dates';
import { nombreBase } from '@/lib/inventario';
import { agruparLotes } from '@/lib/lotes';
import { NOMBRE_MOVIMIENTO } from '@/lib/movimientoInventario';
import { rutaMovimiento } from '@/lib/routes';
import type { useKardex } from '@/hooks/useKardex';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import type { TipoMovimiento } from '@/types/inventario';
import type { DatosKardex } from '@/types/kardex';
import { HojaTicketVenta } from '../caja/turno/HojaTicketVenta';
import { EstadoErp } from '../EstadoErp';
import { SeccionErp } from '../SeccionErp';
import { VacioErp } from '../VacioErp';
import { EncabezadoKardex, FilaKardex } from './FilaKardex';

export function AccionesInventario({ productoId, tipos }: { productoId: string; tipos: TipoMovimiento[] }) {
  const boton = 'inline-flex min-h-11 items-center rounded-tile bg-surface px-3 text-sm font-semibold ring-1 ring-line hover:ring-primary lg:h-10 lg:min-h-0';
  return (
    <>{tipos.map((t) => <Link key={t} href={rutaMovimiento(t, productoId)} className={boton}>{NOMBRE_MOVIMIENTO[t]}</Link>)}</>
  );
}

// Cuántos se ven de entrada: el resto se despliega para no llenar la pantalla.
const RECIENTES = 15;

type Carga = ReturnType<typeof useKardex>;
type AbrirTicket = (ventaId: string, numero: string | null) => void;

function ListaMovimientos({ datos, onTicket }: { datos: DatosKardex; onTicket: AbrirTicket }) {
  const [todos, setTodos] = useState(false);
  const base = datos.producto ? nombreBase(datos.producto).toLowerCase() : 'unidades';
  if (datos.filas.length === 0) {
    return <VacioErp compacto mensaje="Todavía no tiene movimientos. Aparecen al cargar el inventario inicial, comprar o vender." />;
  }
  const filas = todos ? datos.filas : datos.filas.slice(0, RECIENTES);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">Del más nuevo al más viejo. Abrí cada uno para ver su detalle. Cantidades en {base}.</p>
      <EncabezadoKardex />
      <ul className="flex flex-col gap-1.5">{filas.map((f) => <FilaKardex key={f.id} fila={f} base={base} onTicket={onTicket} />)}</ul>
      {datos.filas.length > RECIENTES && (
        <button type="button" onClick={() => setTodos((t) => !t)} aria-expanded={todos}
          className="inline-flex min-h-11 w-fit items-center self-center rounded-tile px-4 text-sm font-semibold text-primary ring-1 ring-line hover:bg-light lg:min-h-10">
          {todos ? `Ver solo los últimos ${RECIENTES}` : `Ver los ${datos.filas.length} movimientos`}
        </button>
      )}
    </div>
  );
}

function Contenido({ carga, onTicket }: { carga: Carga; onTicket: AbrirTicket }) {
  if (carga.isLoading) return <EstadoErp tipo="cargando" />;
  if (carga.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los movimientos" mensaje={carga.error} onReintentar={carga.recargar} />;
  return <ListaMovimientos datos={carga.data} onTicket={onTicket} />;
}

interface MovimientosProps {
  carga: Carga;
  companyId: string;
  empresa: EmpresaTicket;
}

// Un módulo que se abre: cerrado muestra cuántos hay y el último.
export function MovimientosRecientes({ carga, companyId, empresa }: MovimientosProps) {
  const [ticket, setTicket] = useState<{ id: string; numero: string | null } | null>(null);
  const ultimo = carga.data.filas[0];
  return (
    <details id="movimientos" className="group scroll-mt-4 rounded-card bg-surface ring-1 ring-line">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-3 md:px-5 [&::-webkit-details-marker]:hidden">
        <History size={20} aria-hidden className="text-primary" />
        <span className="min-w-0 flex-1">
          {/* Mientras carga no se muestra «(0)»: parecería que el producto no tiene movimientos. */}
          <span className="block font-semibold">{carga.isLoading ? 'Movimientos' : `Movimientos (${carga.data.filas.length})`}</span>
          <span className="block truncate text-sm text-muted">
            {carga.isLoading ? 'Cargando…' : ultimo ? `El último: ${ultimo.documento}` : 'Entradas, salidas y ventas de este producto'}
          </span>
        </span>
        <span className="text-sm font-semibold text-primary group-open:hidden">Abrir</span>
        <ChevronDown size={18} aria-hidden className="text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-line p-3 md:p-4"><Contenido carga={carga} onTicket={(id, numero) => setTicket({ id, numero })} /></div>
      {ticket && <HojaTicketVenta companyId={companyId} venta={ticket} empresa={empresa} onCerrar={() => setTicket(null)} />}
    </details>
  );
}

// Sin lotes con existencia no se muestra.
export function LotesFicha({ carga }: { carga: Carga }) {
  const datos = carga.data;
  const grupos = agruparLotes(datos.lotes, hoyGT());
  const lugar = (id: string) => datos.ubicaciones.find((u) => u.id === id)?.nombre ?? '';
  if (grupos.length === 0) return null;
  return (
    <SeccionErp Icon={Layers} titulo="Lotes" ayuda="El que vence primero, arriba. Lo vencido no se vende: sacalo con una merma.">
      <ul className="flex flex-col gap-2">
        {grupos.map((g) => (
          <li key={g.clave} className={cn('flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-tile px-3 py-2.5 text-sm ring-1',
            g.vencido ? 'bg-gold-soft text-gold-ink ring-gold-soft' : 'bg-light ring-line')}>
            <span><span className="font-semibold">{g.nombre}</span> · {lugar(g.ubicacionId)}</span>
            <span className="tabular font-semibold">{g.cantidad.toLocaleString('es-GT')}</span>
            <span className="w-full text-xs">{g.vence ? `Vence ${g.vence.split('-').reverse().join('/')}${g.vencido ? ' (vencido)' : ''}` : 'Sin vencimiento'}</span>
          </li>
        ))}
      </ul>
    </SeccionErp>
  );
}
