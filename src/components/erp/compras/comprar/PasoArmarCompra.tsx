/**
 * PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 1 de recibir mercadería: proveedor, buscador, renglones y resumen.
 *
 * POR QUÉ EXISTE: Ronda 19 (puntos 99 y 100). Comprar usa PasoPuntoCompra; esta pantalla cambia en la etapa 3.
 *
 * DEPENDE DE: PasosInicio, GrupoCarrito, ResumenCarrito, BarraResumenFija, BuscadorProducto
 * USADO EN:   app/(erp)/compras/recibir/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ShoppingCart } from 'lucide-react';
import type { useProveedores } from '@/hooks/useProveedores';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { agruparLineas } from '@/lib/carritoCompra';
import { llevaExistencia } from '@/lib/inventario';
import type { Producto } from '@/types/catalogo';
import type { Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { BarraResumenFija } from './BarraResumenFija';
import { GrupoCarrito } from './GrupoCarrito';
import { PasosInicio } from './PasosInicio';
import { ResumenCarrito } from './ResumenCarrito';
import { SeccionPaso } from './SeccionPaso';

interface PasoArmarCompraProps {
  datos: DatosInventario;
  forma: FormaLineas & { proveedorId: string; elegirProveedor: (id: string) => void; falta: string | null };
  proveedores: ReturnType<typeof useProveedores>;
  puedeCrearProveedor: boolean;
  recientes?: Recepcion[];
  ocultarProveedor?: boolean;
  onSeguir: () => void;
}

function CarritoVacio() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line px-4 py-7 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary dark:text-dark"><ShoppingCart size={22} aria-hidden /></span>
      <p className="text-sm font-semibold text-dark">No hay productos registrados</p>
      <p className="text-xs text-muted">Búsquelos arriba para agregarlos.</p>
    </div>
  );
}

function ListaArmar({ forma, datos, porId }: { forma: PasoArmarCompraProps['forma']; datos: DatosInventario; porId: Map<string, Producto> }) {
  if (forma.lineas.length === 0) return <CarritoVacio />;
  return (
    <ul aria-label="Productos de la compra" className="flex flex-col divide-y divide-line">
      {agruparLineas(forma.lineas).map((g) => {
        const producto = porId.get(g.productoId);
        return producto ? <GrupoCarrito key={g.clave} grupo={g} producto={producto} productos={datos.productos} forma={forma} /> : null;
      })}
    </ul>
  );
}

function SeccionProductos({ p, numero }: { p: PasoArmarCompraProps; numero: number }) {
  const { forma, datos } = p;
  const porId = new Map(datos.productos.map((x) => [x.id, x]));
  return (
    <SeccionPaso numero={numero} titulo="Agregue los productos" listo={forma.lineas.length > 0}>
      <BuscadorProducto productos={datos.productos.filter(llevaExistencia)} onElegir={(x, pres) => forma.alCarrito(x, pres)} placeholder="Buscar o escanear" />
      <ListaArmar forma={forma} datos={datos} porId={porId} />
      {forma.marcar && forma.falta && (
        <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>
      )}
    </SeccionPaso>
  );
}

export function PasoArmarCompra(props: PasoArmarCompraProps) {
  const { forma, proveedores } = props;
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  const conProveedor = !props.ocultarProveedor;
  const cantidad = agruparLineas(forma.lineas).length;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-2.5">
        <PasosInicio conProveedor={conProveedor} proveedores={proveedores} proveedorId={forma.proveedorId}
          puedeCrearProveedor={props.puedeCrearProveedor} recientes={props.recientes} onProveedor={forma.elegirProveedor} />
        <SeccionProductos p={props} numero={conProveedor ? 2 : 1} />
      </div>
      <ResumenCarrito proveedor={proveedor?.nombre} cantidad={cantidad} total={forma.total} onSeguir={props.onSeguir} />
      <BarraResumenFija cantidad={cantidad} total={forma.total} onSeguir={props.onSeguir} />
    </div>
  );
}
