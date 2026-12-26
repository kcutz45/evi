/**
 * PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 1 «Armar» en una sola pantalla: proveedor arriba
 *            (chips + buscador), buscador de productos, sugerencias «Se
 *            te está acabando», lista de líneas y barra fija abajo.
 *
 * POR QUÉ EXISTE: Ronda 19 (Puntos 99 y 100): reemplaza los pasos
 *            separados de proveedor y productos en compra, pedido y
 *            «Llegó distinto».
 *
 * DEPENDE DE: ./SelectorProveedorRapido.tsx, ./BarraResumenFija.tsx,
 *             ../sugerencias/SugerenciasProveedor.tsx,
 *             ../recepcion/FilaRecepcion.tsx, BuscadorProducto.tsx
 * USADO EN:   app/(erp)/compras/{directa,recibir,pedidos/nuevo}/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Lightbulb, PackagePlus, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import type { PreciosProveedores } from '@/hooks/usePreciosProveedores';
import type { useProveedores } from '@/hooks/useProveedores';
import type { FormaLineas } from '@/hooks/useRecepcion';
import type { RegularesProveedor } from '@/hooks/useRegularesProveedor';
import type { SugerenciasProveedor as SugerenciasData } from '@/hooks/useSugerenciasProveedor';
import { agruparLineas } from '@/lib/carritoCompra';
import { cn } from '@/lib/cn';
import { llevaExistencia } from '@/lib/inventario';
import type { Producto } from '@/types/catalogo';
import type { Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { BarraResumenFija } from './BarraResumenFija';
import type { EntregaCompra } from './ElegirEntrega';
import { GrupoCarrito } from './GrupoCarrito';
import { HojaSugerencias } from './HojaSugerencias';
import { PasosInicio } from './PasosInicio';
import { ResumenCarrito } from './ResumenCarrito';
import { SeccionPaso } from './SeccionPaso';

interface PasoArmarCompraProps {
  datos: DatosInventario;
  forma: FormaLineas & { proveedorId: string; elegirProveedor: (id: string) => void; falta: string | null };
  proveedores: ReturnType<typeof useProveedores>;
  puedeCrearProveedor: boolean;
  recientes?: Recepcion[];
  abiertos?: Pedido[];
  sugerencias?: SugerenciasData;
  /** Lo que se le compra seguido; con sugerencias arma la ventana al elegir proveedor. */
  regulares?: RegularesProveedor;
  onProductoNuevo?: () => void;
  ocultarProveedor?: boolean;
  /** A cuánto cobró cada proveedor (solo al comprar o pedir). */
  precios?: PreciosProveedores;
  entrega?: EntregaCompra;
  onSeguir: () => void;
  onAtras?: () => void;
}

function CarritoVacio() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line px-4 py-7 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary dark:text-dark"><ShoppingCart size={22} aria-hidden /></span>
      <p className="text-sm font-semibold text-dark">Todavía no hay productos</p>
      <p className="text-xs text-muted">Búsquelos arriba para agregarlos.</p>
    </div>
  );
}

function ListaArmar({ forma, datos, porId, precios }: { forma: PasoArmarCompraProps['forma']; datos: DatosInventario; porId: Map<string, Producto>; precios?: PreciosProveedores }) {
  if (forma.lineas.length === 0) return <CarritoVacio />;
  return (
    <ul aria-label="Productos de la compra" className="flex flex-col divide-y divide-line">
      {agruparLineas(forma.lineas).map((g) => {
        const producto = porId.get(g.productoId);
        return producto ? <GrupoCarrito key={g.clave} grupo={g} producto={producto} productos={datos.productos} forma={forma} precios={precios?.get(producto.id) ?? []} /> : null;
      })}
    </ul>
  );
}

const BOTON_SUAVE = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-tile bg-primary-soft px-3.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:h-10 lg:min-h-0';

function SeccionProductos({ p, numero, onSugerencias }: { p: PasoArmarCompraProps; numero: number; onSugerencias?: () => void }) {
  const { forma, datos } = p;
  const porId = new Map(datos.productos.map((x) => [x.id, x]));
  return (
    <SeccionPaso numero={numero} titulo="Agregue los productos" listo={forma.lineas.length > 0}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1 basis-full sm:basis-0">
          <BuscadorProducto productos={datos.productos.filter(llevaExistencia)} onElegir={(x, pres) => forma.alCarrito(x, pres)} placeholder="Buscar o escanear" />
        </div>
        {onSugerencias && <button type="button" onClick={onSugerencias} className={cn(BOTON_SUAVE, 'flex-1 sm:flex-none')}><Lightbulb size={17} aria-hidden /> Sugerencias</button>}
        {p.onProductoNuevo && <button type="button" onClick={p.onProductoNuevo} className={cn(BOTON_SUAVE, 'flex-1 sm:flex-none')}><PackagePlus size={17} aria-hidden /> Producto nuevo</button>}
      </div>
      <ListaArmar forma={forma} datos={datos} porId={porId} precios={p.precios} />
      {forma.marcar && forma.falta && (
        <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>
      )}
    </SeccionPaso>
  );
}

export function PasoArmarCompra(props: PasoArmarCompraProps) {
  const { forma, datos, proveedores, sugerencias, regulares } = props;
  const [ventana, setVentana] = useState<'cerrada' | 'sola' | 'pedida'>('cerrada');
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  const conProveedor = !props.ocultarProveedor;
  const primero = props.entrega ? 2 : 1;
  const conSugerencias = Boolean(proveedor && sugerencias && regulares);
  const elegir = (id: string) => { forma.elegirProveedor(id); setVentana('sola'); };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-2.5">
        <PasosInicio entrega={props.entrega} conProveedor={conProveedor} proveedores={proveedores} proveedorId={forma.proveedorId}
          puedeCrearProveedor={props.puedeCrearProveedor} recientes={props.recientes} abiertos={props.abiertos} onProveedor={elegir} />
        <SeccionProductos p={props} numero={conProveedor ? primero + 1 : primero} onSugerencias={conSugerencias ? () => setVentana('pedida') : undefined} />
      </div>
      <ResumenCarrito proveedor={proveedor?.nombre} cantidad={agruparLineas(forma.lineas).length} total={forma.total} onSeguir={props.onSeguir} />
      <BarraResumenFija cantidad={agruparLineas(forma.lineas).length} total={forma.total} onSeguir={props.onSeguir} onAtras={props.onAtras} />
      {ventana !== 'cerrada' && proveedor && sugerencias && regulares && (
        <HojaSugerencias key={proveedor.id} proveedor={proveedor.nombre} sugerencias={sugerencias} regulares={regulares} pedida={ventana === 'pedida'}
          puestos={new Set(forma.lineas.map((l) => l.productoId))} tipos={new Map(datos.productos.map((p) => [p.id, p]))}
          onAgregar={(p, pres) => forma.alCarrito(p, pres)} onCerrar={() => setVentana('cerrada')} />
      )}
    </div>
  );
}
