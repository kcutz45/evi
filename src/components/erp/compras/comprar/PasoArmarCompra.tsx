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

import { Copy, PackagePlus } from 'lucide-react';
import type { PreciosProveedores } from '@/hooks/usePreciosProveedores';
import type { useProveedores } from '@/hooks/useProveedores';
import type { FormaLineas } from '@/hooks/useRecepcion';
import type { SugerenciasProveedor as SugerenciasData } from '@/hooks/useSugerenciasProveedor';
import { textoDia } from '@/lib/calendarioPedidos';
import { llevaExistencia } from '@/lib/inventario';
import { pedidosAbiertosDe } from '@/lib/repetidos';
import type { Producto } from '@/types/catalogo';
import type { Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { FilaRecepcion } from '../recepcion/FilaRecepcion';
import { SugerenciasProveedor } from '../sugerencias/SugerenciasProveedor';
import { BarraResumenFija } from './BarraResumenFija';
import { FilaCarrito } from './FilaCarrito';
import { ResumenCarrito, type EntregaCompra } from './ResumenCarrito';
import { SelectorProveedorRapido } from './SelectorProveedorRapido';

interface PasoArmarCompraProps {
  datos: DatosInventario;
  forma: FormaLineas & { proveedorId: string; elegirProveedor: (id: string) => void; falta: string | null };
  proveedores: ReturnType<typeof useProveedores>;
  puedeCrearProveedor: boolean;
  recientes?: Recepcion[];
  abiertos?: Pedido[];
  sugerencias?: SugerenciasData;
  onProductoNuevo?: () => void;
  ocultarProveedor?: boolean;
  /** A cuánto cobró cada proveedor (solo al comprar o pedir). */
  precios?: PreciosProveedores;
  entrega?: EntregaCompra;
  onSeguir: () => void;
  onAtras?: () => void;
}

function AvisoPedidoAbierto({ abiertos, proveedorId }: { abiertos: Pedido[] | undefined; proveedorId: string }) {
  const deEste = abiertos && proveedorId ? pedidosAbiertosDe(abiertos, proveedorId) : [];
  if (deEste.length === 0) return null;
  return (
    <p role="alert" className="flex items-center gap-2 rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold/60">
      <Copy size={14} className="flex-none" aria-hidden />
      <span>
        Ya hay {deEste.length === 1 ? 'un pedido abierto' : `${deEste.length} pedidos abiertos`}:{' '}
        {deEste.map((x) => `${x.numero} (${textoDia(x.llega)})`).join(', ')}.
      </span>
    </p>
  );
}

interface ListaArmarProps { forma: PasoArmarCompraProps['forma']; datos: DatosInventario; porId: Map<string, Producto>; precios?: PreciosProveedores }

function ListaArmar({ forma, datos, porId, precios }: ListaArmarProps) {
  if (forma.lineas.length === 0) {
    return <p className="rounded-tile bg-light px-4 py-6 text-center text-sm font-medium text-muted">El carrito está vacío.</p>;
  }
  return (
    <ul aria-label="Productos de la compra" className="flex flex-col divide-y divide-line">
      {forma.lineas.map((l) => {
        const producto = porId.get(l.productoId);
        if (!producto) return null;
        const falta = forma.marcar ? forma.faltas.get(l.clave) ?? null : null;
        if (forma.abierta !== l.clave) {
          return (
            <FilaCarrito key={l.clave} linea={l} producto={producto} proveedorId={forma.proveedorId} precios={precios?.get(producto.id) ?? []}
              falta={falta} hayAviso={(forma.avisos.get(l.clave) ?? []).length > 0} onAbrir={() => forma.abrir(l.clave)}
              onCantidad={(cantidad) => forma.cambiar(l.clave, { cantidad })} onQuitar={() => forma.quitar(l.clave)} />
          );
        }
        return (
          <FilaRecepcion
            key={l.clave}
            linea={l}
            producto={producto}
            productos={datos.productos}
            falta={falta}
            avisos={forma.avisos.get(l.clave) ?? []}
            abierta
            onAbrir={() => forma.abrir(l.clave)}
            onCerrar={() => forma.abrir(null)}
            onCambiar={(c) => forma.cambiar(l.clave, c)}
            onQuitar={() => forma.quitar(l.clave)}
            onAgregarBonificacion={(p, pres, sabor) => forma.agregarBonificacion(l.clave, p, pres, sabor)}
            onCambiarBonificacion={(b, c) => forma.cambiarBonificacion(l.clave, b, c)}
            onQuitarBonificacion={(b) => forma.quitarBonificacion(l.clave, b)}
          />
        );
      })}
    </ul>
  );
}

export function PasoArmarCompra(props: PasoArmarCompraProps) {
  const { forma, datos, proveedores } = props;
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-4 ring-1 ring-line md:p-5">
        {!props.ocultarProveedor && (
          <SelectorProveedorRapido
            proveedores={proveedores}
            proveedorId={forma.proveedorId}
            onElegir={forma.elegirProveedor}
            puedeCrear={props.puedeCrearProveedor}
            recientes={props.recientes}
          />
        )}
        <AvisoPedidoAbierto abiertos={props.abiertos} proveedorId={forma.proveedorId} />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <BuscadorProducto productos={datos.productos.filter(llevaExistencia)} onElegir={(p, pres) => forma.alCarrito(p, pres)} />
          </div>
          {props.onProductoNuevo && (
            <button type="button" onClick={props.onProductoNuevo}
              className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-tile bg-surface px-4 text-sm font-semibold text-dark ring-1 ring-line hover:ring-dark sm:w-auto">
              <PackagePlus size={18} aria-hidden /> Nuevo
            </button>
          )}
        </div>
        <SugerenciasProveedor key={forma.proveedorId || 'sin-prov'} sugerencias={props.sugerencias} proveedorNombre={proveedor?.nombre} />
        <ListaArmar forma={forma} datos={datos} porId={porId} precios={props.precios} />
        {forma.marcar && forma.falta && (
          <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>
        )}
      </div>
      <ResumenCarrito proveedor={proveedor?.nombre} cantidad={forma.lineas.length} total={forma.total} entrega={props.entrega} onSeguir={props.onSeguir} />
      <BarraResumenFija cantidad={forma.lineas.length} total={forma.total} onSeguir={props.onSeguir} onAtras={props.onAtras} />
    </div>
  );
}
