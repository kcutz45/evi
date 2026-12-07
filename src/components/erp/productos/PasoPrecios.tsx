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
import { Input } from '@/components/ui/Input';
import type { CampoFila } from '@/hooks/useFormaProducto';
import { cajasMasCaras, enPlural, precioPorUnidad } from '@/lib/catalogo';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { Errores, FilaPresentacion } from '@/lib/productoSchema';
import { SeccionErp } from '../SeccionErp';

interface PasoPreciosProps {
  filas: FilaPresentacion[];
  errores: Errores;
  unidad: string;
  conPrecios: boolean;
  onCambiar: (clave: string, campo: CampoFila, valor: string) => void;
}

const leidas = (filas: FilaPresentacion[]) =>
  filas.map((f) => ({ ...f, factorN: Number(f.factor.replace(/,/g, '')), precioN: leerMonto(f.precio) }));

function SinPermiso() {
  return (
    <p className="rounded-tile bg-gold-soft p-4 text-sm font-medium text-gold-ink">
      Tu rol no pone precios. El producto queda &ldquo;Sin precio&rdquo; y el Gerente lo completa desde Productos.
    </p>
  );
}

export function PasoPrecios({ filas, errores, unidad, conPrecios, onCambiar }: PasoPreciosProps) {
  const datos = leidas(filas);
  const caras = cajasMasCaras(datos.map((d) => ({ nombre: d.nombre, factor: d.factorN, precio: d.precioN })));
  return (
    <SeccionErp Icon={BadgeDollarSign} tono="mint" titulo="Precio de venta" ayuda="Lista Público, con IVA incluido. Podés dejar alguno vacío.">
      {!conPrecios ? <SinPermiso /> : (
        <ul className="flex flex-col gap-2">
          {datos.map((d) => {
            const porUnidad = precioPorUnidad(d.precioN, d.factorN);
            return (
              <li key={d.clave} className="grid grid-cols-[1fr_1.2fr] items-center gap-3 rounded-tile bg-light p-3">
                <p className="text-sm font-semibold">
                  {d.nombre}
                  <span className="block text-xs font-normal text-muted">{d.factorN} {enPlural(d.factorN, unidad)}</span>
                </p>
                <Input aria-label={`Precio de ${d.nombre}`} inputMode="decimal" placeholder="0.00" icon={<span className="text-sm font-semibold">Q</span>}
                  value={d.precio} error={errores[`${d.clave}.precio`]}
                  hint={porUnidad !== null && d.factorN !== 1 ? `${formatCurrency(porUnidad)} por ${unidad}` : undefined}
                  onChange={(e) => onCambiar(d.clave, 'precio', e.target.value)} />
              </li>
            );
          })}
        </ul>
      )}
      {caras.length > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-tile bg-gold-soft p-3 text-sm font-medium text-gold-ink">
          <AlertTriangle size={17} className="mt-0.5 flex-none" aria-hidden />
          {caras.join(', ')} sale más cara por {unidad} que la unidad suelta. ¿Es correcto?
        </p>
      )}
    </SeccionErp>
  );
}
