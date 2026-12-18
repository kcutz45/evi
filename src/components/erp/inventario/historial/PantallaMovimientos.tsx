/**
 * PantallaMovimientos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Historial de movimientos de inventario: todo lo que entró,
 *            salió o se movió de lugar (compras, ventas, ajustes, mermas,
 *            traslados, inventario inicial), con filtro por tipo y botones
 *            para hacer un ajuste, una merma o un traslado.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) «ver cada uno de los
 *            movimientos y también realizarlo». Solo pinta lo que le da
 *            hooks/useMovimientos.ts.
 *
 * DEPENDE DE: CabeceraPantalla, EsqueletoLista, VacioErp, EstadoErp,
 *             productos/FiltrosProductos (Chip), TarjetaDocumento
 * USADO EN:   app/(erp)/inventario/movimientos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, History, SlidersHorizontal, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { NOMBRE_MOVIMIENTO } from '@/lib/movimientoInventario';
import { OPCIONES_FILTRO } from '@/lib/movimientos';
import { RUTA_INVENTARIO, rutaMovimiento } from '@/lib/routes';
import type { TipoMovimiento } from '@/types/inventario';
import type { DocumentoMovimiento, FiltroMovimientos } from '@/types/movimientos';
import { CabeceraPantalla } from '../../CabeceraPantalla';
import { EsqueletoLista } from '../../EsqueletoLista';
import { EstadoErp } from '../../EstadoErp';
import { VacioErp } from '../../VacioErp';
import { Chip } from '../../productos/FiltrosProductos';
import { TarjetaDocumento } from './TarjetaDocumento';

interface PantallaMovimientosProps {
  documentos: DocumentoMovimiento[];
  isLoading: boolean;
  error: string | null;
  filtro: FiltroMovimientos;
  // Los que este rol puede hacer (vacío: solo mira).
  tipos: TipoMovimiento[];
  onFiltro: (f: FiltroMovimientos) => void;
  onReintentar: () => void;
}

const ICONO: Record<TipoMovimiento, typeof History> = { ajuste: SlidersHorizontal, merma: Trash2, traslado: ArrowLeftRight };

function Hacer({ tipos }: { tipos: TipoMovimiento[] }) {
  if (tipos.length === 0) return undefined;
  return (
    <div className="flex flex-wrap gap-2">
      {tipos.map((t) => {
        const Icono = ICONO[t];
        return (
          <Link key={t} href={rutaMovimiento(t)} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-3.5 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
            <Icono size={17} aria-hidden /> {NOMBRE_MOVIMIENTO[t]}
          </Link>
        );
      })}
    </div>
  );
}

function Lista({ p }: { p: PantallaMovimientosProps }) {
  if (p.isLoading && p.documentos.length === 0) return <EsqueletoLista />;
  if (p.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los movimientos" mensaje={p.error} onReintentar={p.onReintentar} />;
  if (p.documentos.length === 0) {
    return <VacioErp Icon={History} mensaje={p.filtro === 'todos' ? 'Todavía no hay movimientos de inventario.' : 'No hay movimientos de este tipo en los últimos registros.'} />;
  }
  return (
    <ul aria-label="Movimientos" className="flex flex-col gap-2">
      {p.documentos.map((d) => <TarjetaDocumento key={d.clave} d={d} />)}
    </ul>
  );
}

export function PantallaMovimientos(p: PantallaMovimientosProps) {
  return (
    <div className="flex w-full flex-col gap-3 md:gap-4">
      <CabeceraPantalla volver={{ href: RUTA_INVENTARIO, texto: 'Inventario' }} Icon={History} titulo="Movimientos"
        frase="Todo lo que entró, salió o se movió de lugar. Tocá uno para ver sus productos." numeros={[]}
        accion={<Hacer tipos={p.tipos} />} />
      <div role="group" aria-label="Tipo de movimiento" className="sin-barra -mx-1 flex snap-x gap-2 overflow-x-auto px-1 py-0.5 md:flex-wrap">
        {OPCIONES_FILTRO.map((o) => <Chip key={o.valor} activo={p.filtro === o.valor} texto={o.texto} onClick={() => p.onFiltro(o.valor)} />)}
      </div>
      <Lista p={p} />
    </div>
  );
}
