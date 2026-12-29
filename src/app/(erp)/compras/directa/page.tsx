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

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { AvisoCompraPendiente } from '@/components/erp/compras/comprar/AvisoCompraPendiente';
import type { ModoComprar } from '@/components/erp/compras/comprar/ElegirTipoCompra';
import { FlujoAhora } from '@/components/erp/compras/comprar/FlujoComprar';
import { FlujoPedido } from '@/components/erp/compras/comprar/FlujoPedido';
import { FlujoRuta } from '@/components/erp/compras/comprar/FlujoRuta';
import { useCompraPendiente } from '@/hooks/useCompraPendiente';
import { useInventario } from '@/hooks/useInventario';
import { type CompraArmada } from '@/hooks/useLineasHeredadas';
import { useProveedores } from '@/hooks/useProveedores';
import { useRutaDisponible } from '@/hooks/useRutaDisponible';
import { editaProveedores, facturaCompras, pideCompras, recibeCompras } from '@/lib/proveedores';
import type { Sugeridos } from '@/hooks/useSugeridosAlLlegar';
import { leerProductosPedidos } from '@/lib/queComprar';

const SIN_SUGERIDOS: Sugeridos = [];
const FLUJOS = { ahora: FlujoAhora, ruta: FlujoRuta, pedido: FlujoPedido };

function useParametros() {
  const p = useSearchParams();
  const texto = p.get('productos');
  const sugeridos = useMemo(() => leerProductosPedidos(texto), [texto]);
  const proveedor = p.get('proveedor') ?? '';
  return { proveedor, sugeridos, modo: p.get('modo'), continuar: p.get('continuar') !== null, armadoId: p.get('armado'), visitadorId: p.get('visitador') };
}

function useAutoContinuar(activo: boolean, continuar: () => void) {
  const continuoRef = useRef(false);
  const continuarRef = useRef(continuar);
  continuarRef.current = continuar;
  useEffect(() => {
    if (!activo || continuoRef.current) return;
    continuoRef.current = true;
    continuarRef.current();
  }, [activo]);
}

function ComprarContenido({ companyId, permitidos, puedeCrear }: { companyId: string; permitidos: ModoComprar[]; puedeCrear: boolean }) {
  const params = useParametros();
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const ruta = useRutaDisponible(companyId);
  const puede = permitidos.filter((m) => m !== 'ruta' || ruta.disponible);
  // Se entra directo al carrito; el tipo de compra se elige arriba.
  const [modo, setModo] = useState<ModoComprar>(params.modo === 'pedido' && permitidos.includes('pedido') ? 'pedido' : permitidos.find((m) => m !== 'ruta') ?? 'pedido');
  const [armada, setArmada] = useState<CompraArmada | null>(null);
  // Cada vez que se retoma la pendiente el recorrido empieza de nuevo con sus productos.
  const [vuelta, setVuelta] = useState(0);
  const pendiente = useCompraPendiente(companyId);
  const [porDecidir, setPorDecidir] = useState(() => pendiente.compra !== null);
  const continuar = () => {
    const c = pendiente.compra;
    if (!c) return;
    const existen = new Set(inventario.data.productos.map((p) => p.id));
    setArmada({ proveedorId: c.proveedorId, lineas: c.lineas.filter((l) => existen.has(l.productoId)) });
    if (puede.includes(c.modo)) setModo(c.modo);
    setVuelta((v) => v + 1);
    setPorDecidir(false);
  };
  const conCatalogo = inventario.data.productos.length > 0 && !ruta.isLoading;
  const mostrarAviso = porDecidir && !params.armadoId && conCatalogo && pendiente.compra !== null;
  // Desde el resumen de compras ya se eligió continuar.
  const autoContinuar = mostrarAviso && params.continuar;
  useAutoContinuar(autoContinuar, continuar);
  const comun = {
    companyId, puedeCrear, inventario, proveedores, armada, proveedorInicial: armada?.proveedorId ?? params.proveedor,
    sugeridos: armada ? SIN_SUGERIDOS : params.sugeridos, armadoId: params.armadoId, visitadorId: params.visitadorId,
    // Un pedido que se continúa ya está en la base: no ocupa el lugar de la compra pendiente de este dispositivo.
    guardaSola: !porDecidir && !params.armadoId,
    onCambiarModo: (nuevo: ModoComprar, a: CompraArmada) => { setArmada(a); setModo(nuevo); }, tipos: { puede, pronto: permitidos.filter((m) => !puede.includes(m)) },
  };
  const Flujo = FLUJOS[modo];
  return (
    <div className="flex flex-col gap-3.5">
      {mostrarAviso && !autoContinuar && pendiente.compra && (
        <AvisoCompraPendiente compra={pendiente.compra} onContinuar={continuar} onDescartar={() => { pendiente.descartar(); setPorDecidir(false); }} />
      )}
      <Flujo key={`${modo}-${vuelta}-${params.armadoId ?? ''}`} {...comun} />
    </div>
  );
}

export default function CompraDirectaPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const pide = pideCompras(esDueno, activa.roles), factura = facturaCompras(esDueno, activa.roles);
  const permitidos: ModoComprar[] = [
    ...(recibeCompras(esDueno, activa.roles) && factura ? ['ahora' as const] : []),
    ...(pide && factura ? ['ruta' as const] : []), ...(pide ? ['pedido' as const] : []),
  ];
  if (permitidos.length === 0) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no registra compras" mensaje="Solicite al Dueño o al Gerente que registre la compra." />;
  }
  return (
    <Suspense fallback={<EstadoErp tipo="cargando" />}>
      <ComprarContenido key={activa.id} companyId={activa.id} permitidos={permitidos} puedeCrear={editaProveedores(esDueno, activa.roles)} />
    </Suspense>
  );
}
