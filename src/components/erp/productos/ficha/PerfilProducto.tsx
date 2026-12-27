/**
 * PerfilProducto.tsx
 *
 * PROPÓSITO:  Encabezado de la ficha: a la izquierda qué producto es (imagen, nombre,
 *             estado y datos) y a la derecha cuánto hay y a qué precio se vende.
 * POR QUÉ EXISTE: El dueño no lograba entender la ficha (26-dic-2026); lo esencial
 *             queda junto y a la vista en todas las pestañas. El recuadro de la imagen
 *             muestra un ícono hasta que se puedan subir fotografías.
 * DEPENDE DE: lib/inventario.ts, lib/listaProductosVisual.ts, lista/ComunProductos.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 */
import { Barcode, FolderTree, Package, Shapes, Tag } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, llevaExistencia, textoExistencia } from '@/lib/inventario';
import { normalizarNombrePresentacion, resumenPrecios } from '@/lib/listaProductosVisual';
import { NOMBRE_TIPO, type Producto } from '@/types/catalogo';
import type { FichaProducto } from '@/types/precios';
import { BarraFicha, CabeceraFicha, ResumenCeleste } from '../../ficha/CabeceraFicha';
import { AvisosProducto, ICONO_TIPO_PRODUCTO } from '../lista/ComunProductos';

const CIEN = 100;
// La barra se llena al doble del mínimo: a la mitad está justo en el límite.
const VECES_MINIMO = 2;

// Un servicio no lleva existencia: ahí lo que importa es el precio.
function Precio({ p }: { p: Producto }) {
  const { principal } = resumenPrecios(p);
  return <ResumenCeleste titulo="Precio de venta" valor={principal?.precio ? formatCurrency(principal.precio) : 'Sin precio'}
    detalle={principal ? `Por ${normalizarNombrePresentacion(principal.nombre).toLowerCase()}` : 'Ingrese un precio para poder vender'} />;
}

function Existencia({ ficha }: { ficha: FichaProducto }) {
  const p = ficha.producto;
  if (!llevaExistencia(p)) return <Precio p={p} />;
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

export function PerfilProducto({ ficha, categoria, children }: { ficha: FichaProducto; categoria: string | null; children: ReactNode }) {
  const p = ficha.producto;
  const Icon = ICONO_TIPO_PRODUCTO[p.tipo] ?? Package;
  const disponible = !p.archivado && p.presentaciones.some((x) => x.vendible);
  return (
    <CabeceraFicha etiqueta="Datos del producto" titulo={p.nombre} acciones={children} resumen={<Existencia ficha={ficha} />}
      imagen={<span aria-hidden className="grid size-12 flex-none place-items-center rounded-card bg-primary-soft text-primary dark:text-dark md:size-14"><Icon size={26} strokeWidth={1.6} /></span>}
      insignias={<>{disponible && <Badge tone="mint">Disponible para la venta</Badge>}<AvisosProducto producto={p} /></>}
      datos={[
        { Icon: FolderTree, texto: 'Categoría', valor: categoria ?? 'Sin categoría' },
        { Icon: Tag, texto: 'Marca', valor: p.marca ?? 'Sin marca' },
        { Icon: Barcode, texto: 'Código interno', valor: p.sku },
        { Icon: Shapes, texto: 'Tipo', valor: NOMBRE_TIPO[p.tipo] },
      ]} />
  );
}
