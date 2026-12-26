/**
 * page.tsx (/compras/directa)
 * ---------------------------------------------------------------
 * PROPÓSITO: Entrada única «Comprar»: el carrito con su resumen y
 *            después Confirmar. En el resumen se indica si la mercadería
 *            ya se tiene o viene en camino (pedido).
 *
 * POR QUÉ EXISTE: Reemplaza los 6 pasos anteriores de Nueva compra y los
 *            5 de Nuevo pedido por un solo recorrido corto usando los
 *            hooks que dejó Claude en el punto 98.
 *
 * DEPENDE DE: hooks/useRecepcion.ts, hooks/useCompraDirecta.ts,
 *             hooks/usePedidoNuevo.ts, hooks/useSugerenciasProveedor.ts,
 *             components/erp/compras/comprar/*
 * USADO EN:   ruta /compras/directa (RUTA_COMPRA_DIRECTA)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import type { ModoComprar } from '@/components/erp/compras/comprar/ElegirTipoCompra';
import { MarcoComprar } from '@/components/erp/compras/comprar/MarcoComprar';
import { PasoArmarCompra } from '@/components/erp/compras/comprar/PasoArmarCompra';
import { PasoConfirmarCompra } from '@/components/erp/compras/comprar/PasoConfirmarCompra';
import { HojaProductoRapido } from '@/components/erp/compras/directa/HojaProductoRapido';
import { ModoLineasContext } from '@/components/erp/compras/recepcion/modoLineas';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCompraDirecta } from '@/hooks/useCompraDirecta';
import { useInventario } from '@/hooks/useInventario';
import { PASOS_PEDIDO_CORTO, usePedidoNuevo } from '@/hooks/usePedidoNuevo';
import { useLineasHeredadas, type CompraArmada } from '@/hooks/useLineasHeredadas';
import { usePedidos } from '@/hooks/usePedidos';
import { useProductoRapido } from '@/hooks/useProductoRapido';
import { usePreciosProveedores } from '@/hooks/usePreciosProveedores';
import { useProveedores } from '@/hooks/useProveedores';
import { PASOS_ARMAR_CONFIRMAR, useRecepcion } from '@/hooks/useRecepcion';
import { useRecepcionesRecientes } from '@/hooks/useRecepcionesRecientes';
import { useSugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { useSugeridosAlLlegar, type Sugeridos } from '@/hooks/useSugeridosAlLlegar';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { formatCurrency } from '@/lib/formatCurrency';
import { editaProveedores, facturaCompras, pideCompras, recibeCompras } from '@/lib/proveedores';
import { leerProductosPedidos } from '@/lib/queComprar';
import { RUTA_COMPRAS, RUTA_FACTURAS, RUTA_PEDIDOS } from '@/lib/routes';

const SIN_SUGERIDOS: Sugeridos = [];

function textoGuardarAhora(yaGuardada: boolean, modalidad: string, hoy: number): string {
  if (yaGuardada) return 'Terminar de guardar';
  if (modalidad === 'credito') return 'Guardar a crédito';
  return hoy > 0 ? `Guardar y pagar ${formatCurrency(hoy)}` : 'Guardar compra';
}

function useParametros() {
  const p = useSearchParams();
  const texto = p.get('productos');
  const sugeridos = useMemo(() => leerProductosPedidos(texto), [texto]);
  const proveedor = p.get('proveedor') ?? '';
  const modo = p.get('modo');
  return { proveedor, sugeridos, modo };
}

interface FlujoProps {
  companyId: string;
  puedeCrear: boolean;
  // Se cargan una sola vez: cambiar cómo se recibe no vuelve a esperar.
  inventario: ReturnType<typeof useInventario>;
  proveedores: ReturnType<typeof useProveedores>;
  proveedorInicial: string;
  sugeridos: Sugeridos;
  /** Lo armado en el otro modo; al cambiar se entrega lo de este. */
  armada: CompraArmada | null;
  onCambiarModo?: (armada: CompraArmada) => void;
}

// Cambiar cómo se recibe conserva el proveedor y los productos.
const entregaDe = (valor: ModoComprar, forma: CompraArmada, onCambiar?: (a: CompraArmada) => void) =>
  (onCambiar ? { valor, onCambiar: () => onCambiar({ proveedorId: forma.proveedorId, lineas: forma.lineas }) } : undefined);

function FlujoAhora({ companyId, puedeCrear, inventario, proveedores, proveedorInicial, sugeridos, armada, onCambiarModo }: FlujoProps) {
  const router = useRouter();
  const forma = useRecepcion(companyId, inventario.data, proveedores.data, null, proveedorInicial, PASOS_ARMAR_CONFIRMAR);
  const proveedor = proveedores.data.find((p) => p.id === forma.proveedorId);
  const compra = useCompraDirecta(companyId, proveedor, forma.total);
  const sugerencias = useSugerenciasProveedor(companyId, forma.proveedorId, inventario.data, proveedores.data, forma);
  const precios = usePreciosProveedores(companyId, inventario.data.productos);
  useLineasHeredadas(armada, inventario.data.productos.length > 0, forma);
  useSugeridosAlLlegar(forma.actual === 'armar' && Boolean(forma.proveedorId), sugeridos, inventario.data, forma);
  const recientes = useRecepcionesRecientes(companyId, proveedores.data);
  const rapido = useProductoRapido(companyId, inventario.data.productos, inventario.recargar, forma.agregar);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  const seguir = () => {
    if (!forma.final) { void forma.seguir(); return; }
    void compra.guardar(forma.seguir).then((r) => { if (r) router.push(`${RUTA_FACTURAS}?listo=${r}`); });
  };
  const hoy = pagoDeHoy(compra.doc, compra.montos.total);
  return (
    <>
      <MarcoComprar titulo="Comprar" paso={forma.final ? 1 : 0} cancelarHref={RUTA_COMPRAS}
        sucio={forma.lineas.length > 0} >
        {!forma.final ? (
          <PasoArmarCompra datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear}
            recientes={recientes} sugerencias={sugerencias} onProductoNuevo={rapido.abrir} onSeguir={seguir}
            precios={precios} entrega={entregaDe('ahora', forma, onCambiarModo)} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={proveedor} ubicacionId={forma.ubicacionId}
            onUbicacion={forma.elegirUbicacion} compra={compra} sugerencias={sugerencias} recientes={recientes} yaGuardada={compra.yaGuardada}
            textoGuardar={textoGuardarAhora(compra.yaGuardada, compra.doc.modalidad, hoy)}
            enviando={forma.enviando || compra.enviando} onGuardar={seguir} onAtras={forma.atras} />
        )}
      </MarcoComprar>
      {rapido.abierta && <HojaProductoRapido r={rapido} />}
      <AvisoErp texto={forma.error ?? compra.error} onCerrar={forma.error ? forma.cerrarError : compra.cerrarError} />
    </>
  );
}

function FlujoPedido({ companyId, puedeCrear, inventario, proveedores, proveedorInicial, sugeridos, armada, onCambiarModo }: FlujoProps) {
  const router = useRouter();
  const forma = usePedidoNuevo(companyId, inventario.data, proveedores.data, proveedorInicial, sugeridos, PASOS_PEDIDO_CORTO);
  const sugerencias = useSugerenciasProveedor(companyId, forma.proveedorId, inventario.data, proveedores.data, forma);
  const precios = usePreciosProveedores(companyId, inventario.data.productos);
  useLineasHeredadas(armada, inventario.data.productos.length > 0, forma);
  const { abiertos } = usePedidos(companyId, proveedores.data);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  const seguir = () => {
    void forma.seguir().then((id) => { if (id) router.push(`${RUTA_PEDIDOS}?listo=pedido&mandar=${id}`); });
  };
  return (
    <ModoLineasContext.Provider value="pedir">
      <MarcoComprar titulo="Comprar" paso={forma.final ? 1 : 0} cancelarHref={RUTA_COMPRAS}
        sucio={forma.lineas.length > 0 || forma.notas.trim() !== ''} >
        {!forma.final ? (
          <PasoArmarCompra datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear}
            abiertos={abiertos} sugerencias={sugerencias} onSeguir={seguir}
            precios={precios} entrega={entregaDe('pedido', forma, onCambiarModo)} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={forma.proveedor}
            pedido={{ llega: forma.llega, notas: forma.notas, onFecha: forma.elegirFecha, onNotas: forma.escribirNotas }}
            sugerencias={sugerencias} textoGuardar="Guardar pedido" enviando={forma.enviando} onGuardar={seguir} onAtras={forma.atras} />
        )}
      </MarcoComprar>
      <AvisoErp texto={forma.error} onCerrar={forma.cerrarError} />
    </ModoLineasContext.Provider>
  );
}

function ComprarContenido({ companyId, puedeDirecta, puedePedir, puedeCrear }: {
  companyId: string; puedeDirecta: boolean; puedePedir: boolean; puedeCrear: boolean;
}) {
  const params = useParametros();
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  // Se entra directo al carrito; cómo se recibe se elige en el resumen.
  const [modo, setModo] = useState<ModoComprar>(puedePedir && (params.modo === 'pedido' || !puedeDirecta) ? 'pedido' : 'ahora');
  const [armada, setArmada] = useState<CompraArmada | null>(null);
  const cambiar = (nuevo: ModoComprar) => (a: CompraArmada) => { setArmada(a); setModo(nuevo); };
  const comun = {
    companyId, puedeCrear, inventario, proveedores, armada, proveedorInicial: armada?.proveedorId ?? params.proveedor,
    sugeridos: armada ? SIN_SUGERIDOS : params.sugeridos,
  };
  return modo === 'pedido'
    ? <FlujoPedido {...comun} onCambiarModo={puedeDirecta ? cambiar('ahora') : undefined} />
    : <FlujoAhora {...comun} onCambiarModo={puedePedir ? cambiar('pedido') : undefined} />;
}

export default function CompraDirectaPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const puedeDirecta = recibeCompras(esDueno, activa.roles) && facturaCompras(esDueno, activa.roles);
  const puedePedir = pideCompras(esDueno, activa.roles);
  if (!puedeDirecta && !puedePedir) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no registra compras" mensaje="Solicite al Dueño o al Gerente que registre la compra." />;
  }
  return (
    <Suspense fallback={<EstadoErp tipo="cargando" />}>
      <ComprarContenido key={activa.id} companyId={activa.id} puedeDirecta={puedeDirecta} puedePedir={puedePedir}
        puedeCrear={editaProveedores(esDueno, activa.roles)} />
    </Suspense>
  );
}
