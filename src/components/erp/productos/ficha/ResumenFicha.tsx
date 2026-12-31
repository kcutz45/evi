/**
 * ResumenFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primera pestaña: existencia, costo, precio y ganancia; qué se vende, dónde está y sus lotes.
 *
 * POR QUÉ EXISTE: Es lo que se consulta a diario; lo demás vive en su propia pestaña.
 *
 * DEPENDE DE: ficha/FranjaDatos.tsx, lib/fichaCosto.ts, lib/fichaResumen.ts, ./DisponibleVenta.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import type { ReactNode } from 'react';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import { cifrasDeProducto } from '@/lib/cifrasDetalle';
import { cifrasConCosto } from '@/lib/fichaCosto';
import { cuentasFicha } from '@/lib/fichaResumen';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, llevaExistencia } from '@/lib/inventario';
import type { FichaProducto } from '@/types/precios';
import { FranjaDatos } from '../../ficha/FranjaDatos';
import { DatosTecnicos } from './DatosTecnicos';
import { DisponibleVenta } from './DisponibleVenta';
import { TARJETA_FICHA } from './estilosFicha';

interface ResumenFichaProps {
  ficha: FichaProducto;
  veCostos: boolean;
  // Al editar aparecen «Disponible para la venta» y la categoría; al consultar, la ficha técnica.
  puedeEditar: boolean;
  nombreCategoria: string | null;
  onVendible: (presentaciones: string[], vendible: boolean) => Promise<void>;
  categoria: ReactNode;
  lotes: ReactNode;
}

function Renglon({ texto, valor }: { texto: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 text-sm">
      <dt className="text-muted">{texto}</dt>
      <dd className="tabular text-right font-semibold">{valor}</dd>
    </div>
  );
}

// Dónde está y con qué lotes, en la misma tarjeta.
function Existencia({ ficha, veCostos, lotes }: { ficha: FichaProducto; veCostos: boolean; lotes: ReactNode }) {
  const c = cuentasFicha(ficha);
  return (
    <section className={TARJETA_FICHA} aria-label="Existencia">
      <h2 className="font-semibold">Existencia por ubicación</h2>
      <dl className="flex flex-col divide-y divide-line">
        {ficha.existencia.length === 0 && <Renglon texto="Total" valor="Sin existencia" />}
        {ficha.existencia.map((x) => <Renglon key={x.ubicacion} texto={x.ubicacion} valor={enPresentaciones(x.cantidad, ficha.producto)} />)}
        {veCostos && c.hay > 0 && c.valorCosto > 0 && <Renglon texto="Valor al costo" valor={formatCurrency(c.valorCosto)} />}
        {veCostos && c.hay > 0 && c.valorVenta !== null && <Renglon texto="Valor a precio de venta" valor={formatCurrency(c.valorVenta)} />}
      </dl>
      {lotes}
    </section>
  );
}

export function ResumenFicha({ ficha, veCostos, puedeEditar, nombreCategoria, onVendible, categoria, lotes }: ResumenFichaProps) {
  const conExistencias = useVeExistencias();
  // La existencia ya está en el encabezado de la ficha.
  const cifras = (veCostos ? cifrasConCosto(ficha) : cifrasDeProducto(ficha)).filter((c) => c.texto !== 'Existencia');
  return (
    <div className="flex flex-col gap-4">
      <FranjaDatos cifras={cifras} etiqueta="Cifras del producto" />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {puedeEditar
          ? <DisponibleVenta producto={ficha.producto} puedeEditar onCambiar={onVendible} />
          : <DatosTecnicos ficha={ficha} categoria={nombreCategoria} />}
        <div className="flex min-w-0 flex-col gap-4">
          {conExistencias && llevaExistencia(ficha.producto) && <Existencia ficha={ficha} veCostos={veCostos} lotes={lotes} />}
          {puedeEditar && <section className={TARJETA_FICHA} aria-label="Categoría"><h2 className="font-semibold">Categoría</h2>{categoria}</section>}
        </div>
      </div>
    </div>
  );
}
