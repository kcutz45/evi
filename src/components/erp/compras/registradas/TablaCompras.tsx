/**
 * TablaCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista compacta del historial, por mes: buscador y filtros (todas, pagadas, a crédito, anuladas).
 *
 * POR QUÉ EXISTE: Ronda 15 (punto 82): tabla densa. La deuda y sus pagos viven aparte, en «Créditos activos» (docs/PROPUESTA_COMPRAS.md).
 *
 * DEPENDE DE: lib/comprasRegistradas.ts, ../FilaFactura.tsx
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { FileText, Search } from 'lucide-react';
import { useState } from 'react';
import { VacioErp } from '@/components/erp/VacioErp';
import { cn } from '@/lib/cn';
import { buscarCompras, filtrarCompras, porMes, type FiltroCompras } from '@/lib/comprasRegistradas';
import type { Factura, FacturaAnulada } from '@/types/facturas';
import { enCascada } from '../../movimiento';
import { Segmentado } from '../../Segmentado';
import { COLUMNAS_FACTURA, FilaFactura } from '../FilaFactura';
import { ListaAnuladas } from './ListaAnuladas';

export type FiltroLista = FiltroCompras | 'anuladas';

interface TablaComprasProps {
  facturas: Factura[];
  anuladas: FacturaAnulada[];
  filtro: FiltroLista;
  onFiltro: (f: FiltroLista) => void;
  puedeEditar: boolean;
  puedeAnular: boolean;
  onVerDeuda?: (f: Factura) => void;
  onAnotar: (f: Factura) => void;
  onAnular: (f: Factura) => void;
}

const TEXTO_VACIO: Record<FiltroCompras, string> = {
  todas: 'No hay compras con esa búsqueda.',
  credito: 'No tiene compras a crédito con saldo.',
  pagadas: 'Todavía no hay compras pagadas.',
};

type Acciones = Omit<TablaComprasProps, 'facturas' | 'anuladas' | 'filtro' | 'onFiltro'>;

function BloqueTabla({ titulo, lista, ...acciones }: { titulo: string; lista: Factura[] } & Acciones) {
  return (
    <section aria-label={titulo} className="relative flex flex-col gap-1.5 focus-within:z-20">
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">{titulo} · {lista.length}</h3>
      <div className="overflow-visible rounded-sheet bg-surface shadow-card ring-1 ring-line">
        <div className={cn('hidden items-center gap-x-3 rounded-t-card border-b border-line bg-light/70 px-3.5 py-2 text-xs font-medium uppercase tracking-wide text-muted lg:grid', COLUMNAS_FACTURA)} aria-hidden>
          <span>Proveedor</span>
          <span>Documento</span>
          <span>Fecha</span>
          <span className="text-right">Total</span>
          <span>Estado</span>
          <span />
        </div>
        <ul className="divide-y divide-line">
          {lista.map((f) => (
            <FilaFactura
              key={f.id}
              f={f}
              puedeEditar={acciones.puedeEditar}
              puedeAnular={acciones.puedeAnular}
              onVerDeuda={acciones.onVerDeuda && (() => acciones.onVerDeuda?.(f))}
              onAnotar={() => acciones.onAnotar(f)}
              onAnular={() => acciones.onAnular(f)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}

function Grupos({ lista, filtro, ...acciones }: { lista: Factura[]; filtro: FiltroCompras } & Acciones) {
  if (lista.length === 0) return <VacioErp Icon={filtro === 'todas' ? Search : FileText} mensaje={TEXTO_VACIO[filtro]} />;
  return (
    <div className="flex flex-col gap-3">
      {porMes(lista).map((g) => <BloqueTabla key={g.mes} titulo={g.mes} lista={g.facturas} {...acciones} />)}
    </div>
  );
}

export function TablaCompras({ facturas, anuladas, filtro, onFiltro, ...acciones }: TablaComprasProps) {
  const [texto, setTexto] = useState('');
  const encontradas = buscarCompras(facturas, texto);
  const q = texto.trim().toLowerCase();
  const anuladasFiltradas = q ? anuladas.filter((a) => `${a.proveedor} ${a.numero}`.toLowerCase().includes(q)) : anuladas;
  const cuenta = (f: FiltroCompras) => filtrarCompras(encontradas, f).length;
  return (
    <section id="lista-compras" aria-label="Compras" className="flex scroll-mt-5 flex-col gap-2.5">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        <Segmentado etiqueta="Qué compras ver" valor={filtro} onCambiar={onFiltro} opciones={[
          { valor: 'todas', texto: `Todas (${cuenta('todas')})` },
          { valor: 'pagadas', texto: `Pagadas (${cuenta('pagadas')})` },
          { valor: 'credito', texto: `A crédito (${cuenta('credito')})` },
          { valor: 'anuladas', texto: `Anuladas (${anuladasFiltradas.length})` },
        ]} />
        <label className="flex h-11 min-w-0 flex-none items-center gap-2 rounded-tile bg-surface px-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-fuerte lg:h-10 xl:flex-1">
          <Search size={16} className="flex-none text-muted" aria-hidden />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Busque por proveedor o número"
            aria-label="Buscar compras por proveedor o número" className="min-w-0 flex-1 bg-transparent text-base lg:text-sm font-normal outline-none" />
        </label>
      </div>
      {filtro === 'anuladas'
        ? <ListaAnuladas anuladas={anuladasFiltradas} enCascada={enCascada} />
        : <Grupos lista={filtrarCompras(encontradas, filtro)} filtro={filtro} {...acciones} />}
    </section>
  );
}
