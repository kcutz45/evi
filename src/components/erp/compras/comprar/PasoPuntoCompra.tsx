/**
 * PasoPuntoCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 1 de Comprar como punto de venta: proveedor, buscador y productos editables a la izquierda; el ticket, como resumen, a la derecha
 *            (en el celular, en una hoja que abre la barra de abajo).
 *
 * POR QUÉ EXISTE: El dueño pidió que comprar se sintiera como vender (28-dic-2026; docs/PROPUESTA_COMPRAS.md, etapa 2).
 *
 * DEPENDE DE: PasosInicio, ProductosCompra, SugeridosCompra, TicketCompra, BarraResumenFija
 * USADO EN:   components/erp/compras/comprar/FlujoComprar.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { PackagePlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import type { Cotizar } from '@/hooks/useCotizar';
import type { PreciosProveedores } from '@/hooks/usePreciosProveedores';
import type { useProveedores } from '@/hooks/useProveedores';
import type { RegularesProveedor } from '@/hooks/useRegularesProveedor';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { useSugeridosCompra } from '@/hooks/useSugeridosCompra';
import { agruparPorProducto } from '@/lib/carritoCompra';
import { llevaExistencia } from '@/lib/inventario';
import { irALinea } from '@/lib/irALinea';
import type { Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { AvisoErp } from '../../AvisoErp';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { AdelantoSugerencias } from './AdelantoSugerencias';
import { BarraResumenFija } from './BarraResumenFija';
import type { GuardarDespues } from './BotonDespues';
import type { EntregaCompra } from './ElegirEntrega';
import { ListaDelDia } from './ListaDelDia';
import type { FormaTicket } from './LineaTicketCompra';
import { PasosInicio } from './PasosInicio';
import { ProductosCompra } from './ProductosCompra';
import { SugeridosCompra } from './SugeridosCompra';
import { ContenidoTicket, TicketCompra, type EfectivoDisponible } from './TicketCompra';

interface PasoPuntoCompraProps {
  titulo: string;
  datos: DatosInventario;
  forma: FormaTicket & { elegirProveedor: (id: string) => void };
  proveedores: ReturnType<typeof useProveedores>;
  puedeCrearProveedor: boolean;
  recientes?: Recepcion[];
  abiertos?: Pedido[];
  sugerencias: SugerenciasProveedor;
  regulares: RegularesProveedor;
  precios: PreciosProveedores;
  cotizar: Cotizar;
  efectivo?: EfectivoDisponible | null;
  entrega?: EntregaCompra;
  textoSeguir: string;
  despues?: GuardarDespues;
  onProductoNuevo?: () => void;
  onSeguir: () => void;
}

function Buscar({ datos, forma, onProductoNuevo }: Pick<PasoPuntoCompraProps, 'datos' | 'forma' | 'onProductoNuevo'>) {
  return (
    <section aria-label="Agregar productos" className="flex items-start gap-2 rounded-sheet bg-surface p-3 shadow-card ring-1 ring-line">
      <div className="min-w-0 flex-1">
        <BuscadorProducto productos={datos.productos.filter(llevaExistencia)} onElegir={(x, pres) => forma.alCarrito(x, pres)} placeholder="Buscar o escanear" />
      </div>
      {onProductoNuevo && (
        <button type="button" onClick={onProductoNuevo} aria-label="Producto nuevo" title="Producto nuevo"
          className="inline-flex min-h-11 flex-none items-center justify-center gap-2 whitespace-nowrap rounded-tile bg-surface px-3 text-sm font-medium text-dark ring-1 ring-line hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <PackagePlus size={17} aria-hidden /> <span className="hidden sm:inline">Producto nuevo</span>
        </button>
      )}
    </section>
  );
}

export function PasoPuntoCompra(props: PasoPuntoCompraProps) {
  const { forma, datos, proveedores } = props;
  const { productos } = datos;
  const [verTicket, setVerTicket] = useState(false);
  // Al agregar algo que hay que completar, se lleva la vista ahí.
  useEffect(() => { if (forma.abierta) irALinea(forma.abierta, false); }, [forma.abierta]);
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  const sugeridos = useSugeridosCompra({ proveedorId: proveedor?.id ?? '', datos, sugerencias: props.sugerencias, regulares: props.regulares,
    puestos: new Set(forma.lineas.map((l) => l.productoId)), onAgregar: (p, pres, cuantas) => forma.alCarrito(p, pres, cuantas) });
  const seguir = () => {
    const pendiente = proveedor && forma.lineas.find((l) => forma.faltas.get(l.clave));
    props.onSeguir();
    if (pendiente) { setVerTicket(false); irALinea(pendiente.clave); }
  };
  const ticket = { forma, productos, efectivo: props.efectivo, textoSeguir: props.textoSeguir, despues: props.despues, onSeguir: seguir };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 pb-24 lg:grid-cols-[minmax(0,1fr)_22rem] lg:pb-0 2xl:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="flex min-w-0 flex-col gap-2.5">
        <PasosInicio entrega={props.entrega} conProveedor proveedores={proveedores} proveedorId={forma.proveedorId}
          puedeCrearProveedor={props.puedeCrearProveedor} recientes={props.recientes} abiertos={props.abiertos} onProveedor={forma.elegirProveedor} />
        {forma.marcar && forma.falta && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink lg:hidden">{forma.falta}</p>}
        <Buscar datos={datos} forma={forma} onProductoNuevo={props.onProductoNuevo} />
        <ListaDelDia cotizar={props.cotizar} precios={props.precios} proveedorId={forma.proveedorId} />
        <div className="empty:hidden lg:hidden"><AdelantoSugerencias compacto={forma.lineas.length > 0} sugeridos={sugeridos} productos={productos} /></div>
        <ProductosCompra forma={forma} productos={productos} precios={props.precios} cotizar={props.cotizar} />
      </div>
      <TicketCompra titulo={props.titulo} sugeridos={sugeridos} {...ticket} />
      <BarraResumenFija cantidad={agruparPorProducto(forma.lineas).length} total={forma.total} onSeguir={seguir} onVer={() => setVerTicket(true)} />
      <SugeridosCompra proveedor={proveedor?.nombre ?? ''} productos={productos} sugeridos={sugeridos} />
      <AvisoErp texto={props.cotizar.aviso} onCerrar={props.cotizar.cerrarAviso} />
      {verTicket && (
        <div className="lg:hidden">
          <Hoja titulo={props.titulo} onCerrar={() => setVerTicket(false)}><ContenidoTicket {...ticket} onIr={() => setVerTicket(false)} /></Hoja>
        </div>
      )}
    </div>
  );
}
