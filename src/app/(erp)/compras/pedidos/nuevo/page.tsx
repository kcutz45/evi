/**
 * page.tsx (/compras/pedidos/nuevo)
 * ---------------------------------------------------------------
 * PROPÓSITO: Lleva a Comprar con «Realizar un pedido» ya elegido.
 *
 * POR QUÉ EXISTE: Pedir y comprar son un solo recorrido, con las mismas
 *            sugerencias (26-dic-2026); esta ruta se conserva para los
 *            enlaces que ya apuntan aquí.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   ruta /compras/pedidos/nuevo (RUTA_PEDIDO_NUEVO)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { RUTA_COMPRA_DIRECTA } from '@/lib/routes';

function IrAComprar() {
  const router = useRouter();
  const texto = useSearchParams().toString();
  useEffect(() => {
    // Conserva el proveedor y los productos que traiga el enlace.
    const p = new URLSearchParams(texto);
    p.set('modo', 'pedido');
    router.replace(`${RUTA_COMPRA_DIRECTA}?${p.toString()}`);
  }, [router, texto]);
  return <EstadoErp tipo="cargando" />;
}

export default function PedidoNuevoPage() {
  return <Suspense><IrAComprar /></Suspense>;
}
