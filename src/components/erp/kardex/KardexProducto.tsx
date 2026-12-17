/**
 * KardexProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo de inventario dentro de la ficha del producto: los
 *            botones Ajuste / Merma / Traslado, la pestaña Movimientos
 *            y la pestaña Lotes (agrupados, el que vence primero arriba).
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
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { hoyGT } from '@/lib/dates';
import { nombreBase } from '@/lib/inventario';
import { agruparLotes } from '@/lib/lotes';
import { NOMBRE_MOVIMIENTO } from '@/lib/movimientoInventario';
import { rutaMovimiento } from '@/lib/routes';
import type { useKardex } from '@/hooks/useKardex';
import type { TipoMovimiento } from '@/types/inventario';
import type { DatosKardex } from '@/types/kardex';
import { EstadoErp } from '../EstadoErp';
import { VacioErp } from '../VacioErp';
import { EncabezadoKardex, FilaKardex } from './FilaKardex';

export function AccionesInventario({ productoId, tipos }: { productoId: string; tipos: TipoMovimiento[] }) {
  const boton = 'inline-flex min-h-11 items-center rounded-tile bg-surface px-3 text-sm font-semibold ring-1 ring-line hover:ring-primary lg:h-10 lg:min-h-0';
  return (
    <>{tipos.map((t) => <Link key={t} href={rutaMovimiento(t, productoId)} className={boton}>{NOMBRE_MOVIMIENTO[t]}</Link>)}</>
  );
}

function Movimientos({ datos }: { datos: DatosKardex }) {
  const base = datos.producto ? nombreBase(datos.producto).toLowerCase() : 'unidades';
  if (datos.filas.length === 0) {
    return <VacioErp compacto mensaje="Todavía no tiene movimientos. Aparecen al cargar el inventario inicial, comprar o vender." />;
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">Del más nuevo al más viejo. Cantidades en {base}.</p>
      <EncabezadoKardex />
      <ul className="flex flex-col gap-2">{datos.filas.map((f) => <FilaKardex key={f.id} fila={f} base={base} />)}</ul>
    </div>
  );
}

function Lotes({ datos }: { datos: DatosKardex }) {
  const grupos = agruparLotes(datos.lotes, hoyGT());
  const lugar = (id: string) => datos.ubicaciones.find((u) => u.id === id)?.nombre ?? '';
  if (grupos.length === 0) return <VacioErp compacto mensaje="No tiene lotes con existencia." />;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">El que vence primero, arriba. Lo vencido no se vende: sacalo con una merma.</p>
      <ul className="flex flex-col gap-2">
        {grupos.map((g) => (
          <li key={g.clave} className={cn('grid grid-cols-2 gap-2 rounded-tile px-4 py-3 text-sm ring-1 sm:grid-cols-4',
            g.vencido ? 'bg-gold-soft text-gold-ink ring-gold-soft' : 'bg-surface ring-line')}>
            <span className="font-semibold">{g.nombre}</span>
            <span>{lugar(g.ubicacionId)}</span>
            <span>{g.vence ? `Vence ${g.vence.split('-').reverse().join('/')}${g.vencido ? ' (vencido)' : ''}` : 'Sin vencimiento'}</span>
            <span className="tabular font-semibold sm:text-right">{g.cantidad.toLocaleString('es-GT')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// La pestaña de inventario elegida, con su carga y su error.
export function InventarioFicha({ carga, vista }: { carga: ReturnType<typeof useKardex>; vista: 'movimientos' | 'lotes' }) {
  if (carga.isLoading) return <EstadoErp tipo="cargando" />;
  if (carga.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los movimientos" mensaje={carga.error} onReintentar={carga.recargar} />;
  return vista === 'movimientos' ? <Movimientos datos={carga.data} /> : <Lotes datos={carga.data} />;
}
