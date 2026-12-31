/**
 * PerfilProducto.tsx
 *
 * PROPÓSITO:  Tarjeta que identifica el producto en su ficha: imagen, nombre,
 *             estado y cuánto hay. En PC encabeza la columna de la izquierda.
 * POR QUÉ EXISTE: Referencia 04 (Circlue): a la izquierda qué es, a la derecha
 *             lo que se consulta. Queda a la vista en todas las secciones. El
 *             recuadro muestra un ícono hasta que se puedan subir fotografías.
 * DEPENDE DE: lib/inventario.ts, lib/listaProductosVisual.ts, lista/ComunProductos.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 */
import { Package } from 'lucide-react';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, llevaExistencia, textoExistencia } from '@/lib/inventario';
import { normalizarNombrePresentacion, resumenPrecios } from '@/lib/listaProductosVisual';
import type { Producto } from '@/types/catalogo';
import type { FichaProducto } from '@/types/precios';
import { BarraFicha, ResumenCeleste } from '../../ficha/CabeceraFicha';
import { EstadoPunto } from '../../ficha/EstadoPunto';
import { ICONO_TIPO_PRODUCTO } from '../lista/ComunProductos';

const CIEN = 100;
// La barra se llena al doble del mínimo: a la mitad está justo en el límite.
const VECES_MINIMO = 2;

// Un servicio no lleva existencia y hay quien no puede verla: ahí lo que importa es el precio.
function Precio({ p }: { p: Producto }) {
  const { principal } = resumenPrecios(p);
  return <ResumenCeleste titulo="Precio de venta" valor={principal?.precio ? formatCurrency(principal.precio) : 'Sin precio'}
    detalle={principal ? `Por ${normalizarNombrePresentacion(principal.nombre).toLowerCase()}` : 'Ingrese un precio para poder vender'} />;
}

function Existencia({ ficha }: { ficha: FichaProducto }) {
  const conExistencias = useVeExistencias();
  const p = ficha.producto;
  if (!conExistencias || !llevaExistencia(p)) return <Precio p={p} />;
  const total = ficha.existencia.reduce((s, x) => s + x.cantidad, 0);
  const hay = textoExistencia(total, p);
  const bajo = p.minimo > 0 && total < p.minimo;
  return (
    <ResumenCeleste titulo="Existencia" valor={total > 0 ? hay.principal : 'Agotado'} detalle={total > 0 ? hay.equivalencia ?? undefined : undefined}>
      {p.minimo > 0 && (
        <div className="flex flex-col gap-1.5">
          <BarraFicha avance={Math.min(CIEN, (Math.max(total, 0) / (p.minimo * VECES_MINIMO)) * CIEN)} atender={bajo} />
          <p className={bajo ? 'text-xs font-medium text-gold-ink' : 'text-xs text-muted'}>{bajo ? 'Por debajo del mínimo' : 'Mínimo'}: {enPresentaciones(p.minimo, p)}</p>
        </div>
      )}
    </ResumenCeleste>
  );
}

interface Aviso { texto: string; atender?: boolean }

function avisosDe(p: Producto): Aviso[] {
  const sinCodigo = p.tipo !== 'servicio' && p.presentaciones.every((x) => x.codigos.length === 0);
  return [
    ...(p.sabores.length > 1 ? [{ texto: `${p.sabores.length} variantes` }] : []),
    ...(p.presentaciones.length > 1 ? [{ texto: `${p.presentaciones.length} presentaciones` }] : []),
    ...(p.receta ? [{ texto: 'Receta' }] : []),
    ...(sinCodigo ? [{ texto: 'Sin código' }] : []),
    ...(p.presentaciones.some((x) => x.precio === null) ? [{ texto: 'Sin precio', atender: true }] : []),
  ];
}

function Estado({ p }: { p: Producto }) {
  if (p.archivado) return <EstadoPunto texto="Archivado" punto="bg-muted" />;
  return p.presentaciones.some((x) => x.vendible)
    ? <EstadoPunto texto="Disponible para la venta" punto="bg-mint-dark" />
    : <EstadoPunto texto="No disponible" punto="bg-gold-ink" atender />;
}

export function PerfilProducto({ ficha }: { ficha: FichaProducto }) {
  const p = ficha.producto;
  const Icon = ICONO_TIPO_PRODUCTO[p.tipo] ?? Package;
  const avisos = avisosDe(p);
  return (
    <section aria-label="Datos del producto" className="grid gap-3.5 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line sm:grid-cols-2 sm:items-center lg:grid-cols-1">
      <div className="flex min-w-0 items-center gap-3.5 lg:flex-col lg:items-start">
        <span aria-hidden className="grid size-14 flex-none place-items-center rounded-card bg-primary-soft text-primary dark:text-dark lg:h-24 lg:w-full">
          <Icon strokeWidth={1.5} className="size-7 lg:size-11" />
        </span>
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <h1 className="max-w-full break-words text-lg font-semibold leading-tight tracking-tight text-dark md:text-xl">{p.nombre}</h1>
          <Estado p={p} />
          {avisos.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {avisos.map((a) => <li key={a.texto} className={cn('rounded-tile px-2 py-0.5 text-xs font-medium', a.atender ? 'bg-gold-soft text-gold-ink' : 'bg-track text-muted')}>{a.texto}</li>)}
            </ul>
          )}
        </div>
      </div>
      <Existencia ficha={ficha} />
    </section>
  );
}
