/**
 * FlujoPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Realizar un pedido»: se arma, por partes si hace falta, se acuerda quién lo toma y cuándo se paga, y se guarda para enviarlo.
 *
 * POR QUÉ EXISTE: La entrega la hace el proveedor después; con el visitador el pedido se va armando y otra persona puede seguirlo.
 *
 * DEPENDE DE: hooks/usePedidoNuevo.ts, useAcuerdoPedido.ts, usePedidoArmado.ts, FlujoComprar.tsx
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAcuerdoPedido, type AcuerdoEnCurso } from '@/hooks/useAcuerdoPedido';
import { useCompraPendiente } from '@/hooks/useCompraPendiente';
import { usePedidoArmado, type PedidoEnCurso } from '@/hooks/usePedidoArmado';
import { PASOS_PEDIDO_CORTO, usePedidoNuevo, type FormaPedidoNuevo } from '@/hooks/usePedidoNuevo';
import { usePedidos } from '@/hooks/usePedidos';
import { textoDia } from '@/lib/calendarioPedidos';
import { conAcuerdo, textoPago } from '@/lib/pedidoArmado';
import { RUTA_COMPRAS, RUTA_EN_CAMINO, RUTA_PEDIDOS } from '@/lib/routes';
import { enviarArmado } from '@/services/erp/pedidoArmadoService';
import { AvisoErp } from '../../AvisoErp';
import { EstadoErp } from '../../EstadoErp';
import { ModoLineasContext } from '../recepcion/modoLineas';
import { AvisoPedidoArmado } from './AvisoPedidoArmado';
import { entregaDe, useComunFlujo, type Comun, type FlujoProps } from './FlujoComprar';
import { MarcoComprar } from './MarcoComprar';
import { PanelProceso } from './PanelProceso';
import { PasoConfirmarCompra } from './PasoConfirmarCompra';
import { PasoPuntoCompra } from './PasoPuntoCompra';

function enviar(forma: FormaPedidoNuevo, acuerdo: AcuerdoEnCurso, armado: PedidoEnCurso, comun: Comun, alGuardar: () => void) {
  if (!forma.final || forma.falta) { void forma.seguir(); return; }
  const acordado: [string, string][] = !armado.disponible ? [] : [
    ...(acuerdo.visitador ? [['Visitador', acuerdo.visitador] as [string, string]] : []), ['Pago', textoPago(acuerdo.paga)],
  ];
  void comun.correr({
    tipo: 'pedido', proveedor: comun.proveedor, total: forma.total,
    renglones: [['Productos', String(forma.lineas.length)], ['Fecha de entrega', textoDia(forma.llega)], ...acordado, ['Solicitó', comun.usuario]],
  }, async () => {
    const id = await forma.seguir(armado.disponible
      ? (empresa, clave, pedido) => enviarArmado(empresa, clave, conAcuerdo(pedido, acuerdo, armado.abierto)) : undefined);
    if (!id) return null;
    alGuardar();
    return [{ texto: 'Enviar pedido al proveedor', href: `${RUTA_PEDIDOS}?listo=pedido&mandar=${id}` }, { texto: 'Ver por recibir', href: RUTA_EN_CAMINO }];
  });
}

function useFlujoPedido(p: FlujoProps) {
  const { companyId, inventario, proveedores } = p;
  const router = useRouter();
  // Ya guardado y cambiando de pantalla: no se muestra el ticket vacío.
  const [saliendo, setSaliendo] = useState(false);
  const forma = usePedidoNuevo(companyId, inventario.data, proveedores.data, p.proveedorInicial, p.sugeridos, PASOS_PEDIDO_CORTO);
  const acuerdo = useAcuerdoPedido(companyId, forma.proveedor, forma.llega, p.visitadorId);
  const productos = new Set(inventario.data.productos.map((x) => x.id));
  const armado = usePedidoArmado(companyId, forma, acuerdo, { armadoId: p.armadoId, conLineas: p.armada !== null, productos });
  const comun = useComunFlujo(p, 'pedido', forma);
  const { descartar } = useCompraPendiente(companyId);
  const alGuardar = () => { if (p.guardaSola) descartar(); };
  const guardarParaDespues = async () => {
    if (!await armado.guardar()) return;
    setSaliendo(true);
    forma.vaciar();
    alGuardar();
    router.push(`${RUTA_PEDIDOS}?listo=armado`);
  };
  return {
    forma, acuerdo, armado, comun, saliendo, seguir: () => enviar(forma, acuerdo, armado, comun, alGuardar),
    // Solo con proveedor y algo anotado hay qué guardar.
    despues: armado.disponible && forma.proveedor && forma.lineas.length > 0
      ? { texto: 'Guardar y seguir después', enviando: armado.enviando, onClick: () => { void guardarParaDespues(); } } : undefined,
  };
}

export function FlujoPedido(p: FlujoProps) {
  const { companyId, inventario, proveedores } = p;
  const { forma, acuerdo, armado, comun, saliendo, seguir, despues } = useFlujoPedido(p);
  const { abiertos } = usePedidos(companyId, proveedores.data);
  if (saliendo || (inventario.isLoading && inventario.data.productos.length === 0)) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;
  return (
    <ModoLineasContext.Provider value="pedir">
      <MarcoComprar titulo="Comprar" paso={forma.final ? 1 : 0} cancelarHref={RUTA_COMPRAS} sucio={(!p.guardaSola && forma.lineas.length > 0) || forma.notas.trim() !== ''}>
        <AvisoPedidoArmado armado={armado} />
        {!forma.final ? (
          <PasoPuntoCompra datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={p.puedeCrear}
            abiertos={abiertos} sugerencias={comun.sugerencias} regulares={comun.regulares} onSeguir={seguir}
            titulo="Ticket de pedido" textoSeguir="Continuar" despues={despues}
            precios={comun.precios} cotizar={comun.cotizar} entrega={entregaDe('pedido', p, true, forma)} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={forma.proveedor}
            pedido={{ llega: forma.llega, notas: forma.notas, onFecha: forma.elegirFecha, onNotas: forma.escribirNotas, acuerdo: armado.disponible ? acuerdo : undefined }}
            sugerencias={comun.sugerencias} textoGuardar="Guardar pedido" enviando={forma.enviando} onGuardar={seguir} onAtras={forma.atras} despues={despues} />
        )}
      </MarcoComprar>
      <PanelProceso proceso={comun.proceso} />
      <AvisoErp error texto={forma.error ?? armado.error} onCerrar={forma.error ? forma.cerrarError : armado.cerrarError} />
    </ModoLineasContext.Provider>
  );
}
