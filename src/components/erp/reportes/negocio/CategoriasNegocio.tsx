/**
 * CategoriasNegocio.tsx
 *
 * PROPÓSITO:  Las categorías que más se venden, con su margen.
 * POR QUÉ EXISTE: La usan la pantalla Reportes y el Dashboard: un solo dibujo.
 * DEPENDE DE: hooks/useFormaWidget.ts, lib/reporteNegocio.ts, graficas/Reparto.tsx
 * USADO EN:   ./ReporteNegocio.tsx, panel/widgets/WidgetReporte.tsx
 */
'use client';

import { FORMAS, useFormaWidget } from '@/hooks/useFormaWidget';
import { margenDe, type ReporteNegocio } from '@/lib/reporteNegocio';
import { Reparto } from '../../graficas/Reparto';
import { MarcoBloquePanel } from '../../panel/MarcoBloquePanel';

const MAX_CATEGORIAS = 5;

export function CategoriasNegocio({ r }: { r: ReporteNegocio }) {
  const { forma } = useFormaWidget('rep_categorias', FORMAS.rep_categorias);
  const partes = r.categorias.slice(0, MAX_CATEGORIAS).map((c) => {
    const m = margenDe(c);
    return { id: c.categoria, nombre: c.categoria, monto: c.total, detalle: m === null ? 'Sin costo registrado' : `Margen ${m} %` };
  });
  return (
    <MarcoBloquePanel id="categorias" titulo="Categorías que más se venden" detalle={`Las ${MAX_CATEGORIAS} principales`}>
      {partes.length === 0 ? <p className="py-8 text-center text-sm text-muted">No hay ventas en este período.</p> : <Reparto partes={partes} forma={forma} />}
    </MarcoBloquePanel>
  );
}
