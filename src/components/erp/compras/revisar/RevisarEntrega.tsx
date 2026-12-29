/**
 * RevisarEntrega.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Revisar un camión o un pedido contra el ticket de papel y darle
 *            entrada: todo empieza como llegado y solo se corrige lo distinto.
 *
 * POR QUÉ EXISTE: El cajero revisa al llegar y no cambia costos ni productos (dueño,
 *            28-dic-2026; docs/PROPUESTA_COMPRAS.md, etapa 3).
 *
 * DEPENDE DE: hooks/useRevisarEntrega.ts, FilaRevision.tsx, ResumenRevision.tsx
 * USADO EN:   app/(erp)/compras/recibir/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AvisoErp } from '@/components/erp/AvisoErp';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useInventario } from '@/hooks/useInventario';
import { useNombreUsuario } from '@/hooks/useNombreUsuario';
import { useProcesoCompra } from '@/hooks/useProcesoCompra';
import { useProveedores } from '@/hooks/useProveedores';
import { useRevisarEntrega } from '@/hooks/useRevisarEntrega';
import { cn } from '@/lib/cn';
import { noLlegoDe } from '@/lib/revisarEntrega';
import { RUTA_EN_CAMINO, RUTA_INVENTARIO, RUTA_UBICACIONES } from '@/lib/routes';
import type { DatosInventario } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { MarcoComprar } from '../comprar/MarcoComprar';
import { PanelProceso } from '../comprar/PanelProceso';
import { COLUMNAS_REVISION, FilaRevision } from './FilaRevision';
import { ResumenRevision } from './ResumenRevision';

function Formulario({ companyId, pedido, datos, proveedor }: { companyId: string; pedido: Pedido; datos: DatosInventario; proveedor: string }) {
  const forma = useRevisarEntrega(companyId, pedido, datos);
  const revisa = useNombreUsuario();
  const puede = useAccesoErp();
  const { proceso, correr } = useProcesoCompra();
  const guardar = () => {
    if (forma.falta) { forma.marcarFaltas(); return; }
    const faltan = forma.lineas.filter((l) => noLlegoDe(l) > 0).length;
    void correr({
      tipo: 'recepcion', proveedor, total: null,
      renglones: [['Entrega', pedido.numero], ['Guardado en', datos.ubicaciones.find((u) => u.id === forma.ubicacionId)?.nombre ?? ''],
        ...(pedido.seguimiento?.compro ? [['Compró', pedido.seguimiento.compro] as [string, string]] : []), ['Revisó', revisa],
        ['Por recibir', faltan === 0 ? 'Entrega completa' : `${faltan} producto${faltan === 1 ? '' : 's'}`]],
    }, async () => ((await forma.guardar()) ? [{ texto: 'Ver por recibir', href: RUTA_EN_CAMINO }, { texto: 'Ver existencias', href: RUTA_INVENTARIO }] : null));
  };
  return (
    <>
      <MarcoComprar titulo={`Revisar ${pedido.numero}`} subtitulo={proveedor} paso={null} cancelarHref={RUTA_EN_CAMINO} sucio={forma.tocado}>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]">
          <section aria-label="Productos de la entrega" className="rounded-sheet bg-surface shadow-card ring-1 ring-line">
            <p className="border-b border-line px-4 py-3 text-sm text-muted">Compare con el ticket y corrija las diferencias.</p>
            <div aria-hidden className={cn('hidden gap-x-3 border-b border-line bg-light/70 px-4 py-2 text-xs font-medium text-muted sm:grid', COLUMNAS_REVISION)}>
              <span>Producto</span><span className="text-right">Por recibir</span><span className="text-right">Recibido</span>
            </div>
            <ul className="divide-y divide-line">{forma.lineas.map((l) => <FilaRevision key={l.linea.id} l={l} forma={forma} />)}</ul>
          </section>
          <ResumenRevision forma={forma} pedido={pedido} ubicaciones={datos.ubicaciones} revisa={revisa} puedeCrearUbicacion={puede(RUTA_UBICACIONES)} onGuardar={guardar} />
        </div>
      </MarcoComprar>
      <PanelProceso proceso={proceso} />
      <AvisoErp error texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}

export function RevisarEntrega({ companyId, pedido }: { companyId: string; pedido: Pedido }) {
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;
  return <Formulario companyId={companyId} pedido={pedido} datos={inventario.data} proveedor={proveedores.data.find((p) => p.id === pedido.proveedorId)?.nombre ?? ''} />;
}
