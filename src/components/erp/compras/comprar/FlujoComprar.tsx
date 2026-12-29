/**
 * FlujoComprar.tsx
 *
 * PROPÓSITO:  Los dos recorridos de Comprar: compra normal (la mercadería ya está) y
 *             compra por pedido (llegará después).
 * POR QUÉ EXISTE: Vivían en la página; al sumar la compra pendiente y las sugerencias
 *             pasaba de 200 líneas.
 * DEPENDE DE: hooks/useRecepcion.ts, hooks/usePedidoNuevo.ts, hooks/useCompraPendiente.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 */
'use client';

import { useCompraDirecta, type FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { useCompraPendiente, useGuardarPendiente } from '@/hooks/useCompraPendiente';
import { useCotizar } from '@/hooks/useCotizar';
import { useInventario } from '@/hooks/useInventario';
import { useLineasHeredadas, type CompraArmada } from '@/hooks/useLineasHeredadas';
import { PASOS_PEDIDO_CORTO, usePedidoNuevo, type FormaPedidoNuevo } from '@/hooks/usePedidoNuevo';
import { usePedidos } from '@/hooks/usePedidos';
import { usePreciosProveedores } from '@/hooks/usePreciosProveedores';
import { useNombreUsuario } from '@/hooks/useNombreUsuario';
import { useProcesoCompra } from '@/hooks/useProcesoCompra';
import { useProductoRapido } from '@/hooks/useProductoRapido';
import { useProveedores } from '@/hooks/useProveedores';
import { PASOS_ARMAR_CONFIRMAR, useRecepcion, type FormaRecepcion, type LineasRecepcion } from '@/hooks/useRecepcion';
import { useRecepcionesRecientes } from '@/hooks/useRecepcionesRecientes';
import { useRegularesProveedor } from '@/hooks/useRegularesProveedor';
import { useSugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { useSugeridosAlLlegar, type Sugeridos } from '@/hooks/useSugeridosAlLlegar';
import { textoDia } from '@/lib/calendarioPedidos';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_COMPRAS, RUTA_EN_CAMINO, RUTA_FACTURAS, RUTA_INVENTARIO, RUTA_PEDIDOS } from '@/lib/routes';
import { AvisoErp } from '../../AvisoErp';
import { EstadoErp } from '../../EstadoErp';
import { HojaProductoRapido } from '../directa/HojaProductoRapido';
import { ModoLineasContext } from '../recepcion/modoLineas';
import type { EntregaCompra, TiposCompra } from './ElegirEntrega';
import type { ModoComprar } from './ElegirTipoCompra';
import { MarcoComprar } from './MarcoComprar';
import { PanelProceso } from './PanelProceso';
import { PasoConfirmarCompra } from './PasoConfirmarCompra';
import { PasoPuntoCompra } from './PasoPuntoCompra';
import type { EfectivoDisponible } from './TicketCompra';

export const TEXTO_PAGO = { contado: 'De contado', parcial: 'Abono', credito: 'A crédito' } as const;

export function textoGuardarAhora(yaGuardada: boolean, modalidad: string, hoy: number): string {
  if (yaGuardada) return 'Terminar de guardar';
  if (modalidad === 'credito') return 'Guardar a crédito';
  return hoy > 0 ? `Guardar y pagar ${formatCurrency(hoy)}` : 'Guardar compra';
}

export interface FlujoProps {
  companyId: string;
  puedeCrear: boolean;
  // Se cargan una sola vez: cambiar cómo se recibe no vuelve a esperar.
  inventario: ReturnType<typeof useInventario>;
  proveedores: ReturnType<typeof useProveedores>;
  proveedorInicial: string;
  sugeridos: Sugeridos;
  /** Lo armado en el otro modo; al cambiar se entrega lo de este. */
  armada: CompraArmada | null;
  onCambiarModo: (modo: ModoComprar, armada: CompraArmada) => void;
  tipos: TiposCompra;
  /** false: hay otra compra pendiente sin decidir y esta no se guarda sola. */
  guardaSola: boolean;
}

// Cambiar cómo se recibe conserva el proveedor y los productos. Con un solo tipo no se pregunta.
export const entregaDe = (valor: ModoComprar, p: FlujoProps, yaElegida: boolean, forma: CompraArmada): EntregaCompra | undefined =>
  (p.tipos.puede.length + p.tipos.pronto.length > 1
    ? { ...p.tipos, valor, yaElegida, onCambiar: (nuevo) => p.onCambiarModo(nuevo, { proveedorId: forma.proveedorId, lineas: forma.lineas }) } : undefined);

type FormaArmar = LineasRecepcion & { proveedorId: string };

// Lo que comparten los recorridos: sugerencias, precios anteriores, compra pendiente y panel de guardado.
export function useComunFlujo(p: FlujoProps, modo: ModoComprar, forma: FormaArmar) {
  const { companyId, inventario, proveedores } = p;
  const { productos } = inventario.data;
  const proveedor = proveedores.data.find((x) => x.id === forma.proveedorId)?.nombre ?? '';
  useGuardarPendiente(companyId, p.guardaSola, { modo, proveedorId: forma.proveedorId, lineas: forma.lineas, total: forma.total, proveedor });
  useLineasHeredadas(p.armada, productos.length > 0, forma);
  return {
    usuario: useNombreUsuario(), ...useProcesoCompra(), proveedor,
    sugerencias: useSugerenciasProveedor(companyId, forma.proveedorId, inventario.data, proveedores.data, forma),
    precios: usePreciosProveedores(companyId, productos),
    regulares: useRegularesProveedor(companyId, forma.proveedorId, productos),
    cotizar: useCotizar(companyId, inventario.data, forma),
  };
}

export type Comun = ReturnType<typeof useComunFlujo>;

// Al terminar una compra a medias las líneas ya se guardaron: no se dice «Productos 0».
export const productosDe = (n: number): [string, string][] => (n > 0 ? [['Productos', String(n)]] : []);

function guardarAhora(forma: FormaRecepcion, compra: FormaCompraDirecta, comun: Comun, ubicaciones: { id: string; nombre: string }[]) {
  // Si falta algo, el paso lo marca; el panel solo aparece cuando de verdad se guarda.
  // Con la mercadería ya adentro no quedan líneas que revisar: solo falta la compra o el pago.
  if (!compra.yaGuardada && (!forma.final || forma.falta)) { void forma.seguir(); return; }
  if (compra.falta) { void compra.guardar(forma.seguir); return; }
  const donde = ubicaciones.find((u) => u.id === forma.ubicacionId)?.nombre ?? '';
  void comun.correr({
    tipo: 'compra', proveedor: comun.proveedor, total: compra.montos.total,
    renglones: [...productosDe(forma.lineas.length), ['Recibido en', donde], ['Recibió', comun.usuario], ['Pago', TEXTO_PAGO[compra.doc.modalidad]]],
  }, async () => {
    const r = await compra.guardar(forma.seguir);
    return r && [{ texto: 'Ver historial de compras', href: `${RUTA_FACTURAS}?listo=${r}` }, { texto: 'Ver existencias', href: RUTA_INVENTARIO }];
  });
}

function guardarPedido(forma: FormaPedidoNuevo, comun: Comun, alGuardar: () => void) {
  if (!forma.final || forma.falta) { void forma.seguir(); return; }
  void comun.correr({
    tipo: 'pedido', proveedor: comun.proveedor, total: forma.total,
    renglones: [['Productos', String(forma.lineas.length)], ['Fecha de entrega', textoDia(forma.llega)], ['Solicitó', comun.usuario]],
  }, async () => {
    const id = await forma.seguir();
    if (!id) return null;
    alGuardar();
    return [{ texto: 'Enviar pedido al proveedor', href: `${RUTA_PEDIDOS}?listo=pedido&mandar=${id}` }, { texto: 'Ver por recibir', href: RUTA_EN_CAMINO }];
  });
}

// De la caja con que se pagaría. Sin saldo (el rol no lo ve) no se muestra.
export function efectivoDe({ cuentas, pago }: FormaCompraDirecta): EfectivoDisponible | null {
  const cajas = cuentas.data.filter((c) => c.tipo === 'efectivo');
  const caja = cajas.find((c) => c.id === pago.cuentaId) ?? cajas[0];
  return caja?.saldo === undefined ? null : { cuenta: caja.nombre, saldo: caja.saldo };
}

export function FlujoAhora(p: FlujoProps) {
  const { companyId, inventario, proveedores } = p;
  const forma = useRecepcion(companyId, inventario.data, proveedores.data, null, p.proveedorInicial, PASOS_ARMAR_CONFIRMAR);
  const proveedor = proveedores.data.find((x) => x.id === forma.proveedorId);
  const compra = useCompraDirecta(companyId, proveedor, forma.total);
  const comun = useComunFlujo(p, 'ahora', forma);
  useSugeridosAlLlegar(forma.actual === 'armar' && Boolean(forma.proveedorId), p.sugeridos, inventario.data, forma);
  const recientes = useRecepcionesRecientes(companyId, proveedores.data);
  const rapido = useProductoRapido(companyId, inventario.data.productos, inventario.recargar, forma.agregar);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;
  const seguir = () => guardarAhora(forma, compra, comun, inventario.data.ubicaciones);
  const hoy = pagoDeHoy(compra.doc, compra.montos.total);
  return (
    <>
      <MarcoComprar titulo="Comprar" paso={forma.final ? 1 : 0} cancelarHref={RUTA_COMPRAS} sucio={!p.guardaSola && forma.lineas.length > 0}>
        {!forma.final ? (
          <PasoPuntoCompra datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={p.puedeCrear}
            recientes={recientes} sugerencias={comun.sugerencias} regulares={comun.regulares} onProductoNuevo={rapido.abrir} onSeguir={seguir}
            titulo="Ticket de compra" textoSeguir="Continuar al pago" efectivo={efectivoDe(compra)}
            precios={comun.precios} cotizar={comun.cotizar} entrega={entregaDe('ahora', p, p.armada !== null, forma)} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={proveedor} ubicacionId={forma.ubicacionId} recibe={comun.usuario}
            onUbicacion={forma.elegirUbicacion} compra={compra} sugerencias={comun.sugerencias} recientes={recientes} yaGuardada={compra.yaGuardada}
            textoGuardar={textoGuardarAhora(compra.yaGuardada, compra.doc.modalidad, hoy)}
            enviando={forma.enviando || compra.enviando} onGuardar={seguir} onAtras={forma.atras} />
        )}
      </MarcoComprar>
      {rapido.abierta && <HojaProductoRapido r={rapido} />}
      <PanelProceso proceso={comun.proceso} />
      <AvisoErp texto={forma.error ?? compra.error} onCerrar={forma.error ? forma.cerrarError : compra.cerrarError} />
    </>
  );
}

export function FlujoPedido(p: FlujoProps) {
  const { companyId, inventario, proveedores } = p;
  const forma = usePedidoNuevo(companyId, inventario.data, proveedores.data, p.proveedorInicial, p.sugeridos, PASOS_PEDIDO_CORTO);
  const comun = useComunFlujo(p, 'pedido', forma);
  const { descartar } = useCompraPendiente(companyId);
  const { abiertos } = usePedidos(companyId, proveedores.data);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;
  const seguir = () => guardarPedido(forma, comun, () => { if (p.guardaSola) descartar(); });
  return (
    <ModoLineasContext.Provider value="pedir">
      <MarcoComprar titulo="Comprar" paso={forma.final ? 1 : 0} cancelarHref={RUTA_COMPRAS} sucio={(!p.guardaSola && forma.lineas.length > 0) || forma.notas.trim() !== ''}>
        {!forma.final ? (
          <PasoPuntoCompra datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={p.puedeCrear}
            abiertos={abiertos} sugerencias={comun.sugerencias} regulares={comun.regulares} onSeguir={seguir}
            titulo="Ticket de pedido" textoSeguir="Continuar"
            precios={comun.precios} cotizar={comun.cotizar} entrega={entregaDe('pedido', p, true, forma)} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={forma.proveedor}
            pedido={{ llega: forma.llega, notas: forma.notas, onFecha: forma.elegirFecha, onNotas: forma.escribirNotas }}
            sugerencias={comun.sugerencias} textoGuardar="Guardar pedido" enviando={forma.enviando} onGuardar={seguir} onAtras={forma.atras} />
        )}
      </MarcoComprar>
      <PanelProceso proceso={comun.proceso} />
      <AvisoErp texto={forma.error} onCerrar={forma.cerrarError} />
    </ModoLineasContext.Provider>
  );
}
