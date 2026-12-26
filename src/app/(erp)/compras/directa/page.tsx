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
import { Suspense, useEffect, useMemo, useState } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { AvisoCompraPendiente } from '@/components/erp/compras/comprar/AvisoCompraPendiente';
import type { ModoComprar } from '@/components/erp/compras/comprar/ElegirTipoCompra';
import { FlujoAhora, FlujoPedido } from '@/components/erp/compras/comprar/FlujoComprar';
import { useCompraPendiente } from '@/hooks/useCompraPendiente';
import { useInventario } from '@/hooks/useInventario';
import { type CompraArmada } from '@/hooks/useLineasHeredadas';
import { useProveedores } from '@/hooks/useProveedores';
import { editaProveedores, facturaCompras, pideCompras, recibeCompras } from '@/lib/proveedores';
import type { Sugeridos } from '@/hooks/useSugeridosAlLlegar';
import { leerProductosPedidos } from '@/lib/queComprar';

const SIN_SUGERIDOS: Sugeridos = [];

function useParametros() {
  const p = useSearchParams();
  const texto = p.get('productos');
  const sugeridos = useMemo(() => leerProductosPedidos(texto), [texto]);
  const proveedor = p.get('proveedor') ?? '';
  return { proveedor, sugeridos, modo: p.get('modo'), continuar: p.get('continuar') !== null };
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
  // Cada vez que se retoma la pendiente el recorrido empieza de nuevo con sus productos.
  const [vuelta, setVuelta] = useState(0);
  const pendiente = useCompraPendiente(companyId);
  const [porDecidir, setPorDecidir] = useState(() => pendiente.compra !== null);
  const cambiar = (nuevo: ModoComprar) => (a: CompraArmada) => { setArmada(a); setModo(nuevo); };
  const continuar = () => {
    const c = pendiente.compra;
    if (!c) return;
    const existen = new Set(inventario.data.productos.map((p) => p.id));
    setArmada({ proveedorId: c.proveedorId, lineas: c.lineas.filter((l) => existen.has(l.productoId)) });
    setModo(c.modo === 'pedido' ? (puedePedir ? 'pedido' : 'ahora') : (puedeDirecta ? 'ahora' : 'pedido'));
    setVuelta((v) => v + 1);
    setPorDecidir(false);
  };
  const conCatalogo = inventario.data.productos.length > 0;
  const mostrarAviso = porDecidir && conCatalogo && pendiente.compra !== null;
  // Desde el resumen de compras ya se eligió continuar.
  const autoContinuar = mostrarAviso && params.continuar;
  useEffect(() => { if (autoContinuar) continuar(); });
  const comun = {
    companyId, puedeCrear, inventario, proveedores, armada, proveedorInicial: armada?.proveedorId ?? params.proveedor,
    sugeridos: armada ? SIN_SUGERIDOS : params.sugeridos, guardaSola: !porDecidir,
  };
  return (
    <div className="flex flex-col gap-3.5">
      {mostrarAviso && !autoContinuar && pendiente.compra && (
        <AvisoCompraPendiente compra={pendiente.compra} onContinuar={continuar} onDescartar={() => { pendiente.descartar(); setPorDecidir(false); }} />
      )}
      {modo === 'pedido'
        ? <FlujoPedido key={`pedido-${vuelta}`} {...comun} onCambiarModo={puedeDirecta ? cambiar('ahora') : undefined} />
        : <FlujoAhora key={`ahora-${vuelta}`} {...comun} onCambiarModo={puedePedir ? cambiar('pedido') : undefined} />}
    </div>
  );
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
