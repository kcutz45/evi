/**
 * PasoPuntoCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 1 de Comprar como punto de venta: proveedor arriba, buscador y sugeridos a la izquierda, ticket a la derecha
 *            (en el celular, en una hoja que abre la barra de abajo).
 *
 * POR QUÉ EXISTE: El dueño pidió que comprar se sintiera como vender (28-dic-2026; docs/PROPUESTA_COMPRAS.md, etapa 2).
 *
 * DEPENDE DE: PasosInicio, SugeridosCompra, TicketCompra, recepcion/FilaRecepcion, BarraResumenFija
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
import { agruparPorProducto } from '@/lib/carritoCompra';
import { llevaExistencia } from '@/lib/inventario';
import type { Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { AvisoErp } from '../../AvisoErp';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { BarraResumenFija } from './BarraResumenFija';
import type { GuardarDespues } from './BotonDespues';
import type { EntregaCompra } from './ElegirEntrega';
import { ListaDelDia } from './ListaDelDia';
import type { FormaTicket } from './LineaTicketCompra';
import { PasosInicio } from './PasosInicio';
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
    <section aria-label="Agregar productos" className="flex flex-wrap items-start gap-2 rounded-sheet bg-surface p-3 shadow-card ring-1 ring-line">
      <div className="min-w-0 flex-1 basis-full sm:basis-0">
        <BuscadorProducto productos={datos.productos.filter(llevaExistencia)} onElegir={(x, pres) => forma.alCarrito(x, pres)} placeholder="Buscar o escanear" />
      </div>
      {onProductoNuevo && (
        <button type="button" onClick={onProductoNuevo}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-tile bg-primary-soft px-3.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark sm:flex-none">
          <PackagePlus size={17} aria-hidden /> Producto nuevo
        </button>
      )}
    </section>
  );
}

const enColumna = () => window.matchMedia('(min-width: 1024px)').matches;

export function PasoPuntoCompra(props: PasoPuntoCompraProps) {
  const { forma, datos, proveedores } = props;
  const [verTicket, setVerTicket] = useState(false);
  // Al agregar algo que hay que completar, en el celular se abre el ticket: ahí se elige.
  useEffect(() => { if (forma.abierta && !enColumna()) setVerTicket(true); }, [forma.abierta]);
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  const conProveedor = Boolean(proveedor);
  const seguir = () => {
    // Lo que falta está en un renglón: en el celular se abre el ticket para verlo.
    if (forma.falta && conProveedor && forma.lineas.length > 0) setVerTicket(true);
    props.onSeguir();
  };
  const ticket = { forma, productos: datos.productos, precios: props.precios, cotizar: props.cotizar, efectivo: props.efectivo, textoSeguir: props.textoSeguir, despues: props.despues };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_28rem]">
      <div className="flex min-w-0 flex-col gap-2.5">
        <PasosInicio entrega={props.entrega} conProveedor proveedores={proveedores} proveedorId={forma.proveedorId}
          puedeCrearProveedor={props.puedeCrearProveedor} recientes={props.recientes} abiertos={props.abiertos} onProveedor={forma.elegirProveedor} />
        {forma.marcar && forma.falta && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink lg:hidden">{forma.falta}</p>}
        <Buscar datos={datos} forma={forma} onProductoNuevo={props.onProductoNuevo} />
        <ListaDelDia cotizar={props.cotizar} precios={props.precios} proveedorId={forma.proveedorId} />
        {conProveedor && (
          <SugeridosCompra key={forma.proveedorId} proveedor={proveedor?.nombre ?? ''} datos={datos} sugerencias={props.sugerencias} regulares={props.regulares}
            puestos={new Set(forma.lineas.map((l) => l.productoId))} onAgregar={(p, pres, cuantas) => forma.alCarrito(p, pres, cuantas)} />
        )}
      </div>
      <TicketCompra titulo={props.titulo} {...ticket} onSeguir={props.onSeguir} />
      <BarraResumenFija cantidad={agruparPorProducto(forma.lineas).length} total={forma.total} onSeguir={seguir} onVer={() => setVerTicket(true)} />
      <AvisoErp texto={props.cotizar.aviso} onCerrar={props.cotizar.cerrarAviso} />
      {verTicket && (
        <div className="lg:hidden">
          <Hoja titulo={props.titulo} onCerrar={() => setVerTicket(false)}><ContenidoTicket {...ticket} onSeguir={props.onSeguir} /></Hoja>
        </div>
      )}
    </div>
  );
}
