/**
 * PasosInicio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipo de compra y proveedor. Al elegir cada uno se cierra en una línea;
 *            en la computadora quedan uno al lado del otro.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026): «al seleccionar cada cosa ya esconderlo».
 *            Lo ya respondido empujaba los productos hacia abajo.
 *
 * DEPENDE DE: SeccionPaso, ElegirEntrega, SelectorProveedorRapido, lib/repetidos.ts
 * USADO EN:   components/erp/compras/comprar/PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 */
import { Copy } from 'lucide-react';
import { useState } from 'react';
import type { useProveedores } from '@/hooks/useProveedores';
import { textoDia } from '@/lib/calendarioPedidos';
import { cn } from '@/lib/cn';
import { pedidosAbiertosDe } from '@/lib/repetidos';
import type { Recepcion } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';
import { ElegirEntrega, textoEntrega, type EntregaCompra } from './ElegirEntrega';
import { PasoCerrado, SeccionPaso } from './SeccionPaso';
import { detalleDe, SelectorProveedorRapido } from './SelectorProveedorRapido';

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

interface PasosInicioProps {
  entrega?: EntregaCompra;
  conProveedor: boolean;
  proveedores: ReturnType<typeof useProveedores>;
  proveedorId: string;
  puedeCrearProveedor: boolean;
  recientes?: Recepcion[];
  abiertos?: Pedido[];
  onProveedor: (id: string) => void;
}

export function PasosInicio({ entrega, conProveedor, proveedores, proveedorId, puedeCrearProveedor, recientes, abiertos, onProveedor }: PasosInicioProps) {
  const [verTipo, setVerTipo] = useState(!entrega?.yaElegida && !proveedorId);
  const [cambiando, setCambiando] = useState(false);
  const proveedor = proveedores.data.find((p) => p.id === proveedorId);
  const verProveedor = !proveedor || cambiando;
  // Elegir proveedor da por bueno el tipo de compra que estaba marcado.
  const elegir = (id: string) => { onProveedor(id); setCambiando(false); setVerTipo(false); };
  const enUnaLinea = Boolean(entrega) && conProveedor && !verTipo && !verProveedor;
  if (!entrega && !conProveedor) return null;
  return (
    <>
      {enUnaLinea && entrega && proveedor ? (
        <div className="divide-y divide-line rounded-sheet bg-surface shadow-card ring-1 ring-line md:grid md:grid-cols-2 md:divide-x md:divide-y-0">
          <PasoCerrado enGrupo titulo="Tipo de compra" valor={textoEntrega(entrega.valor)} onCambiar={() => setVerTipo(true)} />
          <PasoCerrado enGrupo titulo="Seleccione su proveedor" valor={proveedor.nombre} detalle={detalleDe(proveedor)} onCambiar={() => setCambiando(true)} />
        </div>
      ) : (
        <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-2.5')}>
          {entrega && (
            <SeccionPaso numero={1} titulo="Tipo de compra" listo={!verTipo} cerrado={verTipo ? null : { valor: textoEntrega(entrega.valor), onCambiar: () => setVerTipo(true) }}>
              <ElegirEntrega entrega={entrega} onListo={() => setVerTipo(false)} />
            </SeccionPaso>
          )}
          {conProveedor && (
            <SeccionPaso numero={entrega ? 2 : 1} titulo="Seleccione su proveedor" listo={false}
              cerrado={proveedor && !cambiando ? { valor: proveedor.nombre, detalle: detalleDe(proveedor), onCambiar: () => setCambiando(true) } : null}>
              <SelectorProveedorRapido proveedores={proveedores} abrirYa={cambiando} onElegir={elegir} puedeCrear={puedeCrearProveedor} recientes={recientes} />
            </SeccionPaso>
          )}
        </div>
      )}
      {conProveedor && !verProveedor && <AvisoPedidoAbierto abiertos={abiertos} proveedorId={proveedorId} />}
    </>
  );
}
