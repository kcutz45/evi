/**
 * page.tsx (/compras/recibir)
 * ---------------------------------------------------------------
 * PROPÓSITO: Recibir mercadería en la empresa activa. Desde un pedido:
 *            «Llegó todo» abre directo Confirmar (1 toque); con
 *            &distinto=1 abre Armar → Confirmar. Si la persona puede
 *            pagar, pregunta «¿Ya le pagaste?» y guarda todo junto.
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 100): usa PASOS_LLEGO_TODO,
 *            PASOS_ARMAR_CONFIRMAR y useRecibirYPagar del punto 98.
 *
 * DEPENDE DE: hooks/useRecepcion.ts, hooks/useRecibirYPagar.ts,
 *             components/erp/compras/comprar/*
 * USADO EN:   ruta /compras/recibir (RUTA_RECIBIR)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { MarcoComprar } from '@/components/erp/compras/comprar/MarcoComprar';
import { PanelProceso } from '@/components/erp/compras/comprar/PanelProceso';
import { PasoArmarCompra } from '@/components/erp/compras/comprar/PasoArmarCompra';
import { PasoConfirmarCompra } from '@/components/erp/compras/comprar/PasoConfirmarCompra';
import { RevisarEntrega } from '@/components/erp/compras/revisar/RevisarEntrega';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { useNombreUsuario } from '@/hooks/useNombreUsuario';
import { usePedido } from '@/hooks/usePedidos';
import { useProcesoCompra } from '@/hooks/useProcesoCompra';
import { useProveedores } from '@/hooks/useProveedores';
import { PASOS_ARMAR_CONFIRMAR, PASOS_LLEGO_TODO, useRecepcion } from '@/hooks/useRecepcion';
import { useRecepcionesRecientes } from '@/hooks/useRecepcionesRecientes';
import { useRecibirYPagar } from '@/hooks/useRecibirYPagar';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { formatCurrency } from '@/lib/formatCurrency';
import { estaAbierto, TEXTO_ESTADO_PEDIDO } from '@/lib/pedidos';
import { editaProveedores, facturaCompras, recibeCompras, revisaCompras } from '@/lib/proveedores';
import { RUTA_COMPRAS, RUTA_EN_CAMINO, RUTA_FACTURAS, rutaPedidoDistinto } from '@/lib/routes';
import type { Pedido } from '@/types/pedidos';

interface FormularioProps {
  companyId: string;
  puedeCrear: boolean;
  puedePagar: boolean;
  pedido: Pedido | null;
  distinto: boolean;
}

function textoGuardarRecibir(puedePagar: boolean, modalidad: string | undefined, hoy: number, yaGuardada: boolean): string {
  if (yaGuardada) return 'Terminar de guardar';
  if (!puedePagar) return 'Guardar recepción';
  if (modalidad === 'credito') return 'Guardar a crédito';
  return hoy > 0 ? `Guardar y pagar ${formatCurrency(hoy)}` : 'Guardar recepción';
}

function MarcoRecibir({ forma, pedido, soloConfirmar, children }: {
  forma: ReturnType<typeof useRecepcion>; pedido: Pedido | null; soloConfirmar: boolean; children: React.ReactNode;
}) {
  return (
    <MarcoComprar
      titulo={pedido ? `Recibir ${pedido.numero}` : 'Recibir mercadería'}
      subtitulo={soloConfirmar ? 'Recepción completa' : undefined}
      paso={soloConfirmar ? null : forma.final ? 1 : 0}
      cancelarHref={pedido ? RUTA_EN_CAMINO : RUTA_COMPRAS}
      sucio={forma.lineas.length > 0}
    >
      {children}
    </MarcoComprar>
  );
}

interface DatosGuardar {
  forma: ReturnType<typeof useRecepcion>;
  recibir: ReturnType<typeof useRecibirYPagar>;
  pedido: Pedido | null;
  usuario: string;
  proveedor: string;
  donde: string;
  correr: ReturnType<typeof useProcesoCompra>['correr'];
}

function guardarRecepcion({ forma, recibir, pedido, usuario, proveedor, donde, correr }: DatosGuardar) {
  // Con la mercadería ya adentro no quedan líneas que revisar: solo falta la compra o el pago.
  if (!recibir.compra?.yaGuardada && (!forma.final || forma.falta)) { void forma.seguir(); return; }
  if (recibir.compra?.falta) { void recibir.guardar(); return; }
  const dePedido: [string, string][] = pedido ? [['Pedido', pedido.numero]] : [];
  void correr({
    tipo: 'recepcion', proveedor, total: recibir.compra?.montos.total ?? forma.total,
    renglones: [...dePedido, ...(forma.lineas.length > 0 ? [['Productos', String(forma.lineas.length)] as [string, string]] : []), ['Recibido en', donde], ['Recibió', usuario]],
  }, async () => {
    const r = await recibir.guardar();
    if (!r) return null;
    const ver = r === 'recibido' ? { texto: 'Ver resumen de compras', href: RUTA_COMPRAS } : { texto: 'Ver historial de compras', href: `${RUTA_FACTURAS}?listo=${r}` };
    return [ver, { texto: 'Ver lo que falta recibir', href: RUTA_EN_CAMINO }];
  });
}

function Formulario({ companyId, puedeCrear, puedePagar, pedido, distinto }: FormularioProps) {
  const router = useRouter();
  const usuario = useNombreUsuario();
  const { proceso, correr } = useProcesoCompra();
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const forma = useRecepcion(companyId, inventario.data, proveedores.data, pedido, '', pedido && !distinto ? PASOS_LLEGO_TODO : PASOS_ARMAR_CONFIRMAR);
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  const recibir = useRecibirYPagar(companyId, forma, proveedor, puedePagar);
  const recientes = useRecepcionesRecientes(companyId, proveedores.data);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  const seguir = () => guardarRecepcion({ forma, recibir, pedido, usuario, correr, proveedor: proveedor?.nombre ?? '',
    donde: inventario.data.ubicaciones.find((u) => u.id === forma.ubicacionId)?.nombre ?? '' });
  const hoy = recibir.compra ? pagoDeHoy(recibir.compra.doc, recibir.compra.montos.total) : 0;
  const soloConfirmar = Boolean(pedido && !distinto);
  const yaGuardada = recibir.compra?.yaGuardada ?? false;
  return (
    <>
      <MarcoRecibir forma={forma} pedido={pedido} soloConfirmar={soloConfirmar}>
        {!forma.final ? (
          <PasoArmarCompra datos={inventario.data} forma={forma} proveedores={proveedores}
            puedeCrearProveedor={puedeCrear} recientes={recientes} ocultarProveedor={Boolean(pedido)} onSeguir={seguir} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={proveedor}
            ubicacionId={forma.ubicacionId} recibe={usuario} onUbicacion={forma.elegirUbicacion} compra={recibir.compra}
            textoGuardar={textoGuardarRecibir(puedePagar, recibir.compra?.doc.modalidad, hoy, yaGuardada)}
            recientes={recientes} yaGuardada={yaGuardada}
            onRevisar={pedido && soloConfirmar ? () => router.replace(rutaPedidoDistinto(pedido.id)) : undefined}
            enviando={recibir.enviando} onGuardar={seguir} onAtras={soloConfirmar ? undefined : forma.atras} />
        )}
      </MarcoRecibir>
      <PanelProceso proceso={proceso} />
      <AvisoErp texto={recibir.error} onCerrar={recibir.cerrarError} />
    </>
  );
}

const SIN_ROL = <EstadoErp tipo="sin-empresa" titulo="Su rol no recibe mercadería" mensaje="Solicite al Dueño, al Gerente o al Bodeguero que la reciba." />;

// puedeRecibir false: solo revisa contra el ticket lo que ya se compró o se pidió.
function ConPedido({ companyId, puedeCrear, puedePagar, puedeRecibir }: Omit<FormularioProps, 'pedido' | 'distinto'> & { puedeRecibir: boolean }) {
  const params = useSearchParams();
  const pedidoId = params.get('pedido');
  const distinto = params.get('distinto') === '1';
  const pedido = usePedido(companyId, pedidoId);
  if (!pedidoId && !puedeRecibir) return SIN_ROL;
  if (!pedidoId) return <Formulario companyId={companyId} puedeCrear={puedeCrear} puedePagar={puedePagar} pedido={null} distinto={false} />;
  if (pedido.isLoading && !pedido.data) return <EstadoErp tipo="cargando" />;
  if (pedido.error) return <EstadoErp tipo="error" titulo="No fue posible cargar el pedido" mensaje={pedido.error} onReintentar={pedido.recargar} />;
  if (!pedido.data) return <EstadoErp tipo="error" titulo="Ese pedido no existe" mensaje="Vuelva a Por recibir y selecciónelo de la lista." />;
  if (!estaAbierto(pedido.data)) {
    return <EstadoErp tipo="error" titulo={`El pedido ${pedido.data.numero} ya no está por llegar`}
      mensaje={`Está «${TEXTO_ESTADO_PEDIDO[pedido.data.estado].toLowerCase()}».`} />;
  }
  // Una compra en ruta ya está registrada: solo se revisa.
  const { seguimiento } = pedido.data;
  if (seguimiento && (seguimiento.factura || !puedeRecibir)) return <RevisarEntrega key={pedido.data.id} companyId={companyId} pedido={pedido.data} />;
  if (!puedeRecibir) return SIN_ROL;
  return <Formulario key={`${pedido.data.id}-${distinto ? 'd' : 't'}`} companyId={companyId}
    puedeCrear={puedeCrear} puedePagar={puedePagar} pedido={pedido.data} distinto={distinto} />;
}

function Recibir() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const puedeRecibir = recibeCompras(esDueno, activa.roles);
  if (!puedeRecibir && !revisaCompras(esDueno, activa.roles)) return SIN_ROL;
  return <ConPedido key={activa.id} companyId={activa.id} puedeRecibir={puedeRecibir}
    puedeCrear={editaProveedores(esDueno, activa.roles)} puedePagar={facturaCompras(esDueno, activa.roles)} />;
}

export default function RecibirPage() {
  return <Suspense><Recibir /></Suspense>;
}
