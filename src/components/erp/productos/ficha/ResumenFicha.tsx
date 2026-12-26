/**
 * ResumenFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primera pestaña: existencia, costo, precio y ganancia; qué se vende, dónde está y sus lotes.
 *
 * POR QUÉ EXISTE: Es lo que se consulta a diario; lo demás vive en su propia pestaña.
 *
 * DEPENDE DE: components/erp/FranjaNumeros.tsx, lib/fichaCosto.ts, lib/fichaResumen.ts, ./DisponibleVenta.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import type { ReactNode } from 'react';
import { cifrasDeProducto } from '@/lib/cifrasDetalle';
import { cifrasConCosto } from '@/lib/fichaCosto';
import { cuentasFicha } from '@/lib/fichaResumen';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, llevaExistencia } from '@/lib/inventario';
import type { FichaProducto } from '@/types/precios';
import { FranjaNumeros } from '../../FranjaNumeros';
import { DisponibleVenta } from './DisponibleVenta';
import { TARJETA_FICHA } from './estilosFicha';

interface ResumenFichaProps {
  ficha: FichaProducto;
  veCostos: boolean;
  puedeEditar: boolean;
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

function Existencia({ ficha, veCostos }: { ficha: FichaProducto; veCostos: boolean }) {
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
    </section>
  );
}

export function ResumenFicha({ ficha, veCostos, puedeEditar, onVendible, categoria, lotes }: ResumenFichaProps) {
  // La existencia ya está en el encabezado de la ficha.
  const cifras = (veCostos ? cifrasConCosto(ficha) : cifrasDeProducto(ficha)).filter((c) => c.texto !== 'Existencia');
  return (
    <div className="flex flex-col gap-4">
      <FranjaNumeros cifras={cifras} etiqueta="Cifras del producto" />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <DisponibleVenta producto={ficha.producto} puedeEditar={puedeEditar} onCambiar={onVendible} />
        <div className="flex min-w-0 flex-col gap-4">
          {llevaExistencia(ficha.producto) && <Existencia ficha={ficha} veCostos={veCostos} />}
          <section className={TARJETA_FICHA} aria-label="Categoría"><h2 className="font-semibold">Categoría</h2>{categoria}</section>
          {lotes}
        </div>
      </div>
    </div>
  );
}
