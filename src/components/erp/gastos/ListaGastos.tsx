/**
 * ListaGastos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los gastos del mes, con filtro por tipo.
 *
 * POR QUÉ EXISTE: Una sola caja con líneas finas; tocar uno abre su detalle.
 *            Lo que salió desde Caja o Bancos aparece «Sin clasificar».
 *
 * DEPENDE DE: ../Segmentado.tsx, ../CifraTabla.tsx, ../VacioErp.tsx, lib/gastos.ts
 * USADO EN:   ./PantallaGastos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { fechaCorta, hoyGT } from '@/lib/dates';
import { renglonesDelMes, TEXTO_TIPO_GASTO, TIPOS_GASTO, type FiltroGastos, type RenglonGasto } from '@/lib/gastos';
import type { Gasto, MesDeGastos } from '@/types/gastos';
import { CifraTabla } from '../CifraTabla';
import { Segmentado } from '../Segmentado';
import { VacioErp } from '../VacioErp';

const FILTROS: { valor: FiltroGastos; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' }, ...TIPOS_GASTO.map((t) => ({ valor: t, texto: TEXTO_TIPO_GASTO[t].varios }))];
const FILA = 'flex w-full items-center gap-3 px-4 py-3 text-left';

function Contenido({ titulo, detalle, monto, anulado }: { titulo: string; detalle: string; monto: number; anulado?: boolean }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className={cn('block break-words text-sm font-medium text-dark', anulado && 'text-muted line-through')}>{titulo}</span>
        <span className="block text-xs text-muted">{detalle}</span>
      </span>
      <span className={cn('w-28 flex-none text-sm font-semibold text-dark', anulado && 'text-muted line-through')}><CifraTabla monto={monto} /></span>
    </>
  );
}

function Renglon({ r, hoy, onVer }: { r: RenglonGasto; hoy: string; onVer: (g: Gasto) => void }) {
  if (r.clase === 'suelto') return <div className={FILA}><Contenido titulo={r.descripcion} detalle={`Sin clasificar · ${fechaCorta(r.fecha, hoy)}`} monto={r.monto} /></div>;
  const g = r.gasto;
  const detalle = [g.anulado ? 'Anulado' : null, g.categoria === g.descripcion ? null : g.categoria, g.cuenta, fechaCorta(g.fecha, hoy)].filter(Boolean).join(' · ');
  return (
    <button type="button" onClick={() => onVer(g)} className={cn(FILA, 'transition-colors hover:bg-light focus-visible:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary')}>
      <Contenido titulo={g.descripcion} detalle={detalle} monto={g.monto} anulado={g.anulado} />
    </button>
  );
}

export function ListaGastos({ mes, onVer }: { mes: MesDeGastos; onVer: (g: Gasto) => void }) {
  const [filtro, setFiltro] = useState<FiltroGastos>('todos');
  const hoy = hoyGT();
  const renglones = renglonesDelMes(mes, filtro);
  return (
    <section aria-label="Gastos del mes" className="flex min-w-0 flex-col gap-3">
      <Segmentado etiqueta="Filtrar por tipo" opciones={FILTROS} valor={filtro} onCambiar={setFiltro} />
      {renglones.length === 0 ? <VacioErp Icon={ReceiptText} mensaje="No hay gastos registrados." /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
          {renglones.map((r) => <li key={r.clase === 'gasto' ? r.gasto.id : r.id}><Renglon r={r} hoy={hoy} onVer={onVer} /></li>)}
        </ul>
      )}
    </section>
  );
}
