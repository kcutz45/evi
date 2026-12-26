/**
 * ResumenProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Resumen: lo que se le debe, lo comprado en el año, pedidos por llegar y productos principales.
 *
 * POR QUÉ EXISTE: Responde de un vistazo qué hay pendiente con el proveedor.
 *
 * DEPENDE DE: hooks/useComprasProveedor.ts, lib/historialCompras.ts, lib/porPagar.ts
 * USADO EN:   PantallaProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { useComprasProveedor, usePedidosAbiertos } from '@/hooks/useComprasProveedor';
import { resumenPedido } from '@/lib/calendarioPedidos';
import { enPlural } from '@/lib/catalogo';
import type { CifraFranja } from '@/lib/cifrasDetalle';
import { fechaConAnio, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { productosDeCompras, totalesCompras } from '@/lib/historialCompras';
import { atrasado, faltanPagadas } from '@/lib/pedidos';
import { totalPendiente, totalVencido } from '@/lib/porPagar';
import { textoCredito } from '@/lib/proveedores';
import { RUTA_EN_CAMINO } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import type { CompraProveedor } from '@/types/historialCompras';
import type { Pedido } from '@/types/pedidos';
import type { DocumentoPorPagar } from '@/types/porPagar';
import { ProductosPrincipales } from '../../ficha/ProductosPrincipales';
import { FranjaNumeros } from '../../FranjaNumeros';
import { TARJETA_FICHA } from '../../productos/ficha/estilosFicha';
import { VacioErp } from '../../VacioErp';

const PRINCIPALES = 5;

function cifraDebe(pendientes: DocumentoPorPagar[]): CifraFranja {
  const vencido = totalVencido(pendientes, hoyGT());
  const debe = totalPendiente(pendientes);
  return { texto: 'Por pagar', valor: formatCurrency(debe), tono: vencido > 0 ? 'atender' : 'normal',
    nota: vencido > 0 ? `Vencido: ${formatCurrency(vencido)}` : debe > 0 ? 'Sin vencer' : 'Al día' };
}

const cifraCondiciones = (p: Proveedor): CifraFranja => ({ texto: 'Condiciones', valor: textoCredito(p.diasCredito), nota: resumenPedido(p.pedido) });

function cifras(p: Proveedor, pendientes: DocumentoPorPagar[] | null, compras: CompraProveedor[] | null, error: string | null): CifraFranja[] {
  const t = totalesCompras(compras ?? []);
  const espera = error ? 'No disponible' : '…';
  return [
    ...(pendientes ? [cifraDebe(pendientes)] : []),
    { texto: 'Comprado este año', valor: compras ? formatCurrency(t.total) : espera, nota: compras ? `${t.compras} ${enPlural(t.compras, 'compra')}` : undefined },
    { texto: 'Última compra', valor: !compras ? espera : t.ultima ? fechaConAnio(t.ultima) : 'Ninguna este año' },
    cifraCondiciones(p),
  ];
}

function faltan(p: Pedido): string {
  const n = faltanPagadas(p);
  return n > 0 ? ` · ${n} ${enPlural(n, 'producto')} por recibir` : '';
}

function PorLlegar({ companyId, proveedorId }: { companyId: string; proveedorId: string }) {
  const { data, error } = usePedidosAbiertos(companyId, proveedorId);
  const hoy = hoyGT();
  return (
    <section className={TARJETA_FICHA} aria-label="Pedidos por llegar">
      <h2 className="font-semibold">Pedidos por llegar</h2>
      {error ? <p role="alert" className="text-sm font-medium text-gold-ink">{error}</p>
        : !data ? <p className="text-sm text-muted">Cargando…</p>
          : data.length === 0 ? <VacioErp compacto mensaje="No hay pedidos pendientes." /> : (
            <ul className="flex flex-col divide-y divide-line">
              {data.map((p) => (
                <li key={p.id}>
                  <Link href={RUTA_EN_CAMINO} className="flex min-h-11 items-center gap-3 py-2 text-sm hover:bg-light">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold">{p.numero}{atrasado(p, hoy) && <Badge tone="gold">Atrasado</Badge>}</span>
                      <span className="block text-xs text-muted">Llega el {fechaConAnio(p.llega)}{faltan(p)}</span>
                    </span>
                    <ChevronRight size={16} className="flex-none text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
    </section>
  );
}

interface ResumenProveedorProps {
  companyId: string;
  proveedor: Proveedor;
  // null si el rol no ve lo que se debe.
  pendientes: DocumentoPorPagar[] | null;
  veCostos: boolean;
}

function ConCompras({ companyId, proveedor, pendientes }: ResumenProveedorProps) {
  const c = useComprasProveedor(companyId, proveedor.id);
  const productos = productosDeCompras(c.data ?? []);
  return (
    <div className="flex flex-col gap-4">
      <FranjaNumeros cifras={cifras(proveedor, pendientes, c.data, c.error)} etiqueta="Cifras del proveedor" />
      {c.error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {c.error}<button type="button" onClick={c.recargar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <PorLlegar companyId={companyId} proveedorId={proveedor.id} />
        {productos.length > 0 && <ProductosPrincipales titulo="Productos que más le compra" productos={productos} maximo={PRINCIPALES} />}
      </div>
    </div>
  );
}

// Sin permiso de comprar ni siquiera se consultan los montos.
export function ResumenProveedor(p: ResumenProveedorProps) {
  if (p.veCostos) return <ConCompras {...p} />;
  return (
    <div className="flex flex-col gap-4">
      <FranjaNumeros cifras={[...(p.pendientes ? [cifraDebe(p.pendientes)] : []), cifraCondiciones(p.proveedor)]} etiqueta="Cifras del proveedor" />
      <PorLlegar companyId={p.companyId} proveedorId={p.proveedor.id} />
    </div>
  );
}
