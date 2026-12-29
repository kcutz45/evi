/**
 * PasoPrecios.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 3 de "Nuevo producto": precio de cada presentación en
 *            la lista Público (con IVA), con el precio por unidad debajo
 *            y un aviso si la caja sale más cara que la unidad suelta.
 *
 * POR QUÉ EXISTE: Poner precios es de Dueño y Gerente (precios.editar).
 *            Si tu rol no puede, el paso lo dice y el producto queda
 *            "Sin precio" para que el Gerente lo complete.
 *
 * USADO EN:   components/erp/productos/AsistenteProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, BadgeDollarSign } from 'lucide-react';
import { Ayuda } from '@/components/ui/Ayuda';
import { Input } from '@/components/ui/Input';
import type { CampoFila } from '@/hooks/useFormaProducto';
import { cajasMasCaras, enPlural, precioPorUnidad } from '@/lib/catalogo';
import { formatCurrency, leerCosto, leerMonto } from '@/lib/formatCurrency';
import { margenDe } from '@/lib/margen';
import type { Errores, FilaPresentacion } from '@/lib/productoSchema';
import { SeccionErp } from '../SeccionErp';

interface PasoPreciosProps {
  filas: FilaPresentacion[];
  errores: Errores;
  unidad: string;
  conPrecios: boolean;
  onCambiar: (clave: string, campo: CampoFila, valor: string) => void;
}

const AYUDA = [
  { titulo: 'Costo', texto: 'Lo que usted paga al proveedor. Ingrese el de la caja o el de la unidad: el otro se calcula. Con él se calcula cuánto gana; el cliente no lo ve.' },
  { titulo: 'Precio de venta', texto: 'Lo que paga el cliente, con IVA incluido. Ingréselo por presentación: uno para la unidad y otro para la caja.' },
  { titulo: 'Precios por cantidad', texto: 'Para cobrar menos al llevar más, agréguelos en la ficha del producto, sección Precios.' },
];

const leidas = (filas: FilaPresentacion[]) =>
  filas.map((f) => ({ ...f, factorN: Number(f.factor.replace(/,/g, '')), precioN: leerMonto(f.precio), costoN: leerCosto(f.costo) }));
type Leida = ReturnType<typeof leidas>[number];

// «Ganás Q2.50 (25 %)» debajo del precio cuando hay costo y precio.
function ayudaPrecio(d: Leida, unidad: string): string | undefined {
  const m = margenDe(d.precioN, d.costoN ?? 0);
  if (m) return m.ganancia > 0 ? `Gana ${formatCurrency(m.ganancia)} (${m.porcentaje}%)` : 'Queda por debajo del costo';
  const porUnidad = precioPorUnidad(d.precioN, d.factorN);
  return porUnidad !== null && d.factorN !== 1 ? `${formatCurrency(porUnidad)} por ${unidad}` : undefined;
}

function FilaPrecio({ d, errores, unidad, onCambiar }: { d: Leida; errores: Errores; unidad: string; onCambiar: PasoPreciosProps['onCambiar'] }) {
  return (
    <li className="grid grid-cols-2 items-start gap-3 rounded-tile bg-light p-3 sm:grid-cols-[1fr_1fr_1.2fr]">
      <p className="col-span-2 text-sm font-semibold sm:col-span-1 sm:pt-2">
        {d.nombre}
        <span className="block text-xs font-normal text-muted">{d.factorN} {enPlural(d.factorN, unidad)}</span>
      </p>
      <Input label="Costo (opcional)" inputMode="decimal" placeholder="0.00" icon={<span className="text-sm font-semibold">Q</span>}
        value={d.costo} error={errores[`${d.clave}.costo`]} hint={d.costoCalculado ? 'Calculado. Puede cambiarlo.' : undefined}
        onChange={(e) => onCambiar(d.clave, 'costo', e.target.value)} />
      <Input label="Precio de venta" inputMode="decimal" placeholder="0.00" icon={<span className="text-sm font-semibold">Q</span>}
        value={d.precio} error={errores[`${d.clave}.precio`]} hint={ayudaPrecio(d, unidad)}
        onChange={(e) => onCambiar(d.clave, 'precio', e.target.value)} />
    </li>
  );
}

function SinPermiso() {
  return (
    <p className="rounded-tile bg-gold-soft p-4 text-sm font-medium text-gold-ink">
      Su rol no pone precios. El producto queda &ldquo;Sin precio&rdquo; y el Gerente lo completa desde Productos.
    </p>
  );
}

export function PasoPrecios({ filas, errores, unidad, conPrecios, onCambiar }: PasoPreciosProps) {
  const datos = leidas(filas);
  const caras = cajasMasCaras(datos.map((d) => ({ nombre: d.nombre, factor: d.factorN, precio: d.precioN })));
  return (
    <SeccionErp Icon={BadgeDollarSign} tono="mint" titulo="Costo y precio de venta"
      ayuda="Precio al público con IVA. Con un costo se calculan los demás.">
      {conPrecios && <Ayuda puntos={AYUDA} />}
      {!conPrecios ? <SinPermiso /> : (
        <ul className="flex flex-col gap-2">
          {datos.map((d) => <FilaPrecio key={d.clave} d={d} errores={errores} unidad={unidad} onCambiar={onCambiar} />)}
        </ul>
      )}
      {caras.length > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-tile bg-gold-soft p-3 text-sm font-medium text-gold-ink">
          <AlertTriangle size={17} className="mt-0.5 flex-none" aria-hidden />
          {caras.join(', ')} tiene mayor precio por {unidad} que la unidad suelta. ¿Es correcto?
        </p>
      )}
    </SeccionErp>
  );
}
