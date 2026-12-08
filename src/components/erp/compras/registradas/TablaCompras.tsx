/**
 * TablaCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La lista de compras registradas: buscador por proveedor o
 *            número, filtro (todas, por pagar, vencidas, pagadas,
 *            anuladas) y las compras agrupadas por mes.
 *
 * POR QUÉ EXISTE: Con muchas compras no había cómo encontrar una, y la
 *            tabla cortaba los nombres. Por pagar y vencidas se ordenan
 *            por lo que vence primero. Solo pinta.
 *
 * DEPENDE DE: lib/comprasRegistradas.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search } from 'lucide-react';
import { useState } from 'react';
import { buscarCompras, filtrarCompras, porMes, type FiltroCompras } from '@/lib/comprasRegistradas';
import type { Factura, FacturaAnulada } from '@/types/facturas';
import { enCascada } from '../../movimiento';
import { Segmentado } from '../../Segmentado';
import { FilaFactura } from '../FilaFactura';
import { ListaAnuladas } from './ListaAnuladas';

export type FiltroLista = FiltroCompras | 'anuladas';

interface TablaComprasProps {
  facturas: Factura[];
  anuladas: FacturaAnulada[];
  filtro: FiltroLista;
  onFiltro: (f: FiltroLista) => void;
  puedeEditar: boolean;
  puedeAnular: boolean;
  onPagar: (f: Factura) => void;
  onAnotar: (f: Factura) => void;
  onAnular: (f: Factura) => void;
}

const VACIO = 'rounded-card bg-surface px-6 py-12 text-center text-sm font-medium text-muted ring-1 ring-line';
const TEXTO_VACIO: Record<FiltroCompras, string> = {
  todas: 'No hay compras con esa búsqueda.',
  debe: 'No le debés nada a ningún proveedor.',
  vencidas: 'Nada vencido: vas al día.',
  pagadas: 'Todavía no hay compras pagadas.',
};

function Grupos({ lista, filtro, ...acciones }: { lista: Factura[]; filtro: FiltroCompras } & Omit<TablaComprasProps, 'facturas' | 'anuladas' | 'filtro' | 'onFiltro'>) {
  if (lista.length === 0) return <p className={VACIO}>{TEXTO_VACIO[filtro]}</p>;
  // Por pagar y vencidas van por fecha de vencimiento: no se parten por mes.
  const grupos = filtro === 'debe' || filtro === 'vencidas' ? [{ mes: '', facturas: lista }] : porMes(lista);
  return (
    <div className="flex flex-col gap-4">
      {grupos.map((g) => (
        <section key={g.mes || 'lista'} aria-label={g.mes || 'Compras'} className="flex flex-col gap-2">
          {g.mes && <h3 className="px-1 text-xs font-medium uppercase tracking-wide text-muted">{g.mes} · {g.facturas.length}</h3>}
          <ul className="flex flex-col gap-2">
            {g.facturas.map((f, i) => (
              <FilaFactura key={f.id} f={f} puedeEditar={acciones.puedeEditar} puedeAnular={acciones.puedeAnular} className={enCascada(i)}
                onPagar={() => acciones.onPagar(f)} onAnotar={() => acciones.onAnotar(f)} onAnular={() => acciones.onAnular(f)} />
            ))}
          </ul>
        </section>
      ))}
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
    <section id="lista-compras" aria-label="Compras" className="flex scroll-mt-5 flex-col gap-3">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        <Segmentado etiqueta="Qué compras ver" valor={filtro} onCambiar={onFiltro} opciones={[
          { valor: 'todas', texto: `Todas (${cuenta('todas')})` },
          { valor: 'debe', texto: `Por pagar (${cuenta('debe')})` },
          { valor: 'vencidas', texto: `Vencidas (${cuenta('vencidas')})` },
          { valor: 'pagadas', texto: `Pagadas (${cuenta('pagadas')})` },
          { valor: 'anuladas', texto: `Anuladas (${anuladasFiltradas.length})` },
        ]} />
        <label className="flex h-11 min-w-0 flex-none items-center xl:flex-1 gap-2 rounded-tile bg-surface px-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-fuerte">
          <Search size={16} className="flex-none text-muted" aria-hidden />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscá por proveedor o número"
            aria-label="Buscar compras por proveedor o número" className="min-w-0 flex-1 bg-transparent text-sm font-normal outline-none" />
        </label>
      </div>
      {filtro === 'anuladas'
        ? <ListaAnuladas anuladas={anuladasFiltradas} enCascada={enCascada} />
        : <Grupos lista={filtrarCompras(encontradas, filtro)} filtro={filtro} {...acciones} />}
    </section>
  );
}
