/**
 * KardexProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla del Kardex de un producto: cuánto hay y dónde,
 *            cuánto vale, sus lotes y la lista de movimientos.
 *
 * POR QUÉ EXISTE: Fase 3. Cuando el conteo no cuadra, aquí se ve qué
 *            pasó: la compra, las ventas, la merma. Solo pinta: los
 *            datos vienen de hooks/useKardex.ts.
 *
 * USADO EN:   app/(erp)/inventario/[id]/page.tsx
 * ---------------------------------------------------------------
 */
import { ArrowLeft, History, Layers } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { nombreLote } from '@/lib/lotes';
import { NOMBRE_MOVIMIENTO } from '@/lib/movimientoInventario';
import { RUTA_INVENTARIO, rutaMovimiento, rutaProducto } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { TipoMovimiento } from '@/types/inventario';
import type { DatosKardex } from '@/types/kardex';
import { SeccionErp } from '../SeccionErp';
import { EncabezadoKardex, FilaKardex } from './FilaKardex';

interface KardexProductoProps {
  datos: DatosKardex & { producto: Producto };
  // Ajuste, merma o traslado: los que el rol puede hacer.
  tipos: TipoMovimiento[];
}

function Cifra({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-card bg-surface p-4 ring-1 ring-line">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <p className="tabular break-words text-lg font-semibold">{valor}</p>
    </div>
  );
}

function Resumen({ datos }: Pick<KardexProductoProps, 'datos'>) {
  const { producto, existencia: e, ubicaciones } = datos;
  const base = nombreBase(producto).toLowerCase();
  const donde = ubicaciones.map((u) => `${u.nombre}: ${e?.porUbicacion[u.id] ?? 0}`).join(' · ');
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Cifra titulo="Hay" valor={enPresentaciones(e?.total ?? 0, producto)} />
      <Cifra titulo={`Dónde (${base})`} valor={donde || '—'} />
      <Cifra titulo={`Costo por ${base}`} valor={e && e.costo > 0 ? formatCurrency(e.costo) : 'Sin costo'} />
      <Cifra titulo="Vale" valor={formatCurrency(e?.valor ?? 0)} />
    </div>
  );
}

function Lotes({ datos }: Pick<KardexProductoProps, 'datos'>) {
  const hoy = hoyGT();
  const nombre = (id: string) => datos.ubicaciones.find((u) => u.id === id)?.nombre ?? '';
  if (datos.lotes.length === 0) return null;
  return (
    <SeccionErp Icon={Layers} titulo="Lotes con existencia" ayuda="El que vence primero, arriba. Lo vencido no se vende: sacalo con una merma.">
      <ul className="flex flex-wrap gap-2">
        {datos.lotes.map((l) => {
          const vencido = !!l.vence && l.vence < hoy;
          return (
            <li key={`${l.id}-${l.ubicacionId}`} className={cn('rounded-tile px-3 py-2 text-xs font-medium ring-1',
              vencido ? 'bg-gold-soft text-gold-ink ring-gold-soft' : 'bg-surface ring-line')}>
              {nombreLote(l.codigo)} · {nombre(l.ubicacionId)} · {l.cantidad}
              {l.vence ? ` · vence ${l.vence.split('-').reverse().join('/')}` : ''}{vencido ? ' (vencido)' : ''}
            </li>
          );
        })}
      </ul>
    </SeccionErp>
  );
}

function Acciones({ producto, tipos }: { producto: Producto; tipos: TipoMovimiento[] }) {
  const boton = 'inline-flex min-h-11 items-center rounded-tile bg-surface px-3 text-sm font-semibold ring-1 ring-line hover:ring-primary lg:h-10 lg:min-h-0';
  return (
    <div className="flex flex-wrap gap-2">
      {tipos.map((t) => <Link key={t} href={rutaMovimiento(t, producto.id)} className={boton}>{NOMBRE_MOVIMIENTO[t]}</Link>)}
      <Link href={rutaProducto(producto.id)} className={boton}>Ver producto</Link>
    </div>
  );
}

export function KardexProducto({ datos, tipos }: KardexProductoProps) {
  const base = nombreBase(datos.producto).toLowerCase();
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={RUTA_INVENTARIO} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0">
          <ArrowLeft size={16} aria-hidden /> Inventario
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{datos.producto.nombre}</h1>
          <Acciones producto={datos.producto} tipos={tipos} />
        </div>
      </header>
      <Resumen datos={datos} />
      <Lotes datos={datos} />
      <SeccionErp Icon={History} titulo="Movimientos" ayuda={`Del más nuevo al más viejo. Cantidades en ${base}.`}>
        {datos.filas.length === 0 ? (
          <p className="rounded-card bg-surface px-6 py-10 text-center text-sm font-medium text-muted ring-1 ring-line">
            Todavía no tiene movimientos. Aparecen al cargar el inventario inicial, comprar o vender.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <EncabezadoKardex />
            <ul className="flex flex-col gap-2">{datos.filas.map((f) => <FilaKardex key={f.id} fila={f} base={base} />)}</ul>
          </div>
        )}
      </SeccionErp>
    </div>
  );
}
