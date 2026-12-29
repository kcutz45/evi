/**
 * FlujoRuta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Realizar una compra»: se compra y se paga (o se debe) hoy, y la
 *            mercadería queda en Por recibir hasta que el cajero la revisa.
 *
 * POR QUÉ EXISTE: Pedido del dueño (28-dic-2026): se compra en la capital y llega en el
 *            camión; antes no se podía registrar sin recibirla.
 *
 * DEPENDE DE: FlujoComprar.tsx (lo común), hooks/usePedidoNuevo.ts, hooks/useCompraDirecta.ts,
 *             services/erp/rutaService.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCompraDirecta, type FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { PASOS_PEDIDO_CORTO, usePedidoNuevo, type FormaPedidoNuevo } from '@/hooks/usePedidoNuevo';
import { usePedidos } from '@/hooks/usePedidos';
import { useProductoRapido } from '@/hooks/useProductoRapido';
import { textoDia } from '@/lib/calendarioPedidos';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { RUTA_COMPRAS, RUTA_EN_CAMINO, RUTA_FACTURAS } from '@/lib/routes';
import { confirmarCompraEnRuta } from '@/services/erp/rutaService';
import type { Json } from '@/types/supabaseErp';
import { AvisoErp } from '../../AvisoErp';
import { EstadoErp } from '../../EstadoErp';
import { HojaProductoRapido } from '../directa/HojaProductoRapido';
import { ModoLineasContext } from '../recepcion/modoLineas';
import { efectivoDe, entregaDe, productosDe, TEXTO_PAGO, textoGuardarAhora, useComunFlujo, type Comun, type FlujoProps } from './FlujoComprar';
import { MarcoComprar } from './MarcoComprar';
import { PanelProceso } from './PanelProceso';
import { PasoConfirmarCompra } from './PasoConfirmarCompra';
import { PasoPuntoCompra } from './PasoPuntoCompra';

// Lo pedido y la compra se guardan juntos: o quedan los dos o ninguno.
const conCompra = (pedido: Json, compra: Json): Json => ({ ...(pedido as Record<string, Json>), invoice: compra });

function guardarRuta(forma: FormaPedidoNuevo, compra: FormaCompraDirecta, comun: Comun) {
  // Ya guardada, solo falta el pago: no quedan líneas que revisar.
  if (!compra.yaGuardada && (!forma.final || forma.falta)) { void forma.seguir(); return; }
  if (compra.falta) { void compra.guardar(() => Promise.resolve(null)); return; }
  void comun.correr({
    tipo: 'ruta', proveedor: comun.proveedor, total: compra.montos.total,
    renglones: [...productosDe(forma.lineas.length), ['Llega', textoDia(forma.llega)], ['Compró', comun.usuario], ['Pago', TEXTO_PAGO[compra.doc.modalidad]]],
  }, async () => {
    const r = await compra.guardar(() => forma.seguir((empresa, clave, pedido) => confirmarCompraEnRuta(empresa, clave, conCompra(pedido, compra.payloadRuta()))));
    return r && [{ texto: 'Ver por recibir', href: RUTA_EN_CAMINO }, { texto: 'Ver historial de compras', href: `${RUTA_FACTURAS}?listo=${r}` }];
  });
}

export function FlujoRuta(p: FlujoProps) {
  const { companyId, inventario, proveedores } = p;
  const forma = usePedidoNuevo(companyId, inventario.data, proveedores.data, p.proveedorInicial, p.sugeridos, PASOS_PEDIDO_CORTO);
  const compra = useCompraDirecta(companyId, forma.proveedor, forma.total, true);
  const comun = useComunFlujo(p, 'ruta', forma);
  const { abiertos } = usePedidos(companyId, proveedores.data);
  const rapido = useProductoRapido(companyId, inventario.data.productos, inventario.recargar, forma.agregar);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;
  const seguir = () => guardarRuta(forma, compra, comun);
  return (
    <ModoLineasContext.Provider value="pedir">
      <MarcoComprar titulo="Comprar" paso={forma.final ? 1 : 0} cancelarHref={RUTA_COMPRAS} sucio={!p.guardaSola && forma.lineas.length > 0}>
        {!forma.final ? (
          <PasoPuntoCompra datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={p.puedeCrear}
            abiertos={abiertos} sugerencias={comun.sugerencias} regulares={comun.regulares} onProductoNuevo={rapido.abrir} onSeguir={seguir}
            titulo="Ticket de compra" textoSeguir="Continuar al pago" efectivo={efectivoDe(compra)}
            precios={comun.precios} cotizar={comun.cotizar} entrega={entregaDe('ruta', p, true, forma)} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={forma.proveedor} compra={compra} yaGuardada={compra.yaGuardada}
            pedido={{ llega: forma.llega, notas: forma.notas, onFecha: forma.elegirFecha, onNotas: forma.escribirNotas }} sugerencias={comun.sugerencias}
            textoGuardar={textoGuardarAhora(compra.yaGuardada, compra.doc.modalidad, pagoDeHoy(compra.doc, compra.montos.total))}
            enviando={forma.enviando || compra.enviando} onGuardar={seguir} onAtras={forma.atras} />
        )}
      </MarcoComprar>
      {rapido.abierta && <HojaProductoRapido r={rapido} />}
      <PanelProceso proceso={comun.proceso} />
      <AvisoErp texto={forma.error ?? compra.error} onCerrar={forma.error ? forma.cerrarError : compra.cerrarError} />
    </ModoLineasContext.Provider>
  );
}
