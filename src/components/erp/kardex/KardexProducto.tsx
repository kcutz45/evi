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
import { History } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { hoyGT } from '@/lib/dates';
import { coincide } from '@/lib/historialProducto';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { agruparLotes } from '@/lib/lotes';
import { EXPLICA_MOVIMIENTO, NOMBRE_MOVIMIENTO } from '@/lib/movimientoInventario';
import { rutaMovimiento } from '@/lib/routes';
import type { useKardex } from '@/hooks/useKardex';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import type { TipoMovimiento } from '@/types/inventario';
import type { DatosKardex } from '@/types/kardex';
import { HojaTicketVenta } from '../caja/turno/HojaTicketVenta';
import { EstadoErp } from '../EstadoErp';
import { ICONO_MOVIMIENTO } from '../inventario/iconosMovimiento';
import { VacioErp } from '../VacioErp';
import { EncabezadoKardex, FilaKardex } from './FilaKardex';

export function AccionesInventario({ productoId, tipos }: { productoId: string; tipos: TipoMovimiento[] }) {
  const boton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-tile bg-surface px-3 text-sm font-medium text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:min-h-0 lg:px-3.5';
  return (
    <>
      {tipos.map((t) => {
        const Icono = ICONO_MOVIMIENTO[t];
        return (
          <Link key={t} href={rutaMovimiento(t, productoId)} title={EXPLICA_MOVIMIENTO[t]} className={boton}>
            <Icono size={16} className="hidden flex-none text-muted sm:block" aria-hidden />{NOMBRE_MOVIMIENTO[t]}
          </Link>
        );
      })}
    </>
  );
}

// Cuántos se ven de entrada: el resto se despliega para no llenar la pantalla.
const RECIENTES = 15;

type Carga = ReturnType<typeof useKardex>;
type AbrirTicket = (ventaId: string, numero: string | null) => void;

const textoDe = (f: DatosKardex['filas'][number]) => [f.documento, f.nota, f.lote, f.de, f.a,
  f.detalle?.tipo === 'venta' ? f.detalle.cliente : f.detalle?.proveedor].filter(Boolean).join(' ');

function ListaMovimientos({ datos, onTicket }: { datos: DatosKardex; onTicket: AbrirTicket }) {
  const [todos, setTodos] = useState(false);
  const [texto, setTexto] = useState('');
  const base = datos.producto ? nombreBase(datos.producto).toLowerCase() : 'unidades';
  if (datos.filas.length === 0) return <VacioErp Icon={History} mensaje="Este producto todavía no tiene movimientos." />;
  const vistas = texto.trim() ? datos.filas.filter((f) => coincide(textoDe(f), texto)) : datos.filas;
  const filas = todos ? vistas : vistas.slice(0, RECIENTES);
  return (
    <div className="flex flex-col gap-3">
      <Input label="Buscar" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Cliente, proveedor, documento o lote" />
      {vistas.length === 0 && <VacioErp compacto mensaje="Ningún movimiento coincide con la búsqueda." />}
      {vistas.length > 0 && <EncabezadoKardex />}
      <ul className="flex flex-col gap-1.5">{filas.map((f) => <FilaKardex key={f.id} fila={f} base={base} onTicket={onTicket} />)}</ul>
      {vistas.length > RECIENTES && (
        <button type="button" onClick={() => setTodos((t) => !t)} aria-expanded={todos}
          className="inline-flex min-h-11 w-fit items-center self-center rounded-tile px-4 text-sm font-semibold text-primary ring-1 ring-line hover:bg-light lg:min-h-10">
          {todos ? `Ver solo los últimos ${RECIENTES}` : `Ver los ${vistas.length} movimientos`}
        </button>
      )}
    </div>
  );
}

interface MovimientosProps {
  carga: Carga;
  companyId: string;
  empresa: EmpresaTicket;
}

export function MovimientosRecientes({ carga, companyId, empresa }: MovimientosProps) {
  const [ticket, setTicket] = useState<{ id: string; numero: string | null } | null>(null);
  if (carga.isLoading) return <EstadoErp tipo="cargando" />;
  if (carga.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los movimientos" mensaje={carga.error} onReintentar={carga.recargar} />;
  return (
    <>
      <ListaMovimientos datos={carga.data} onTicket={(id, numero) => setTicket({ id, numero })} />
      {ticket && <HojaTicketVenta companyId={companyId} venta={ticket} empresa={empresa} onCerrar={() => setTicket(null)} />}
    </>
  );
}

// Sin lotes con existencia no se muestra.
export function LotesFicha({ carga }: { carga: Carga }) {
  const datos = carga.data;
  const grupos = agruparLotes(datos.lotes, hoyGT());
  const lugar = (id: string) => datos.ubicaciones.find((u) => u.id === id)?.nombre ?? '';
  if (grupos.length === 0) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-line pt-3.5">
      <h3 className="font-semibold">Lotes</h3>
      <ul className="flex flex-col divide-y divide-line">
        {grupos.map((g) => (
          <li key={g.clave} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="font-medium text-dark">{g.nombre}</span><span className="text-muted"> · {lugar(g.ubicacionId)}</span>
              <span className={cn('block text-xs', g.vencido ? 'font-medium text-gold-ink' : 'text-muted')}>{g.vence ? `${g.vencido ? 'Venció' : 'Vence'} el ${g.vence.split('-').reverse().join('/')}` : 'Sin vencimiento'}</span>
            </span>
            <span className="tabular flex-none font-semibold">{datos.producto ? enPresentaciones(g.cantidad, datos.producto) : g.cantidad.toLocaleString('es-GT')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
