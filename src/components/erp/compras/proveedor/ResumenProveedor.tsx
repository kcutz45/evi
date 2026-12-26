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

import { CalendarCheck, ChevronRight, Receipt, Wallet } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { useComprasProveedor, usePedidosAbiertos } from '@/hooks/useComprasProveedor';
import { enPlural } from '@/lib/catalogo';
import { fechaConAnio, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { productosDeCompras, totalesCompras } from '@/lib/historialCompras';
import { atrasado, faltanPagadas } from '@/lib/pedidos';
import { RUTA_EN_CAMINO } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import type { CompraProveedor } from '@/types/historialCompras';
import type { Pedido } from '@/types/pedidos';
import { ProductosPrincipales } from '../../ficha/ProductosPrincipales';
import { TARJETA_FICHA } from '../../productos/ficha/estilosFicha';
import { TarjetasCifra, type CifraResumen } from '../../TarjetaCifra';
import { VacioErp } from '../../VacioErp';
import { Visitadores } from './Visitadores';

const PRINCIPALES = 5;

function cifras(compras: CompraProveedor[]): CifraResumen[] {
  const t = totalesCompras(compras);
  return [
    { titulo: 'Comprado este año', valor: formatCurrency(t.total), detalle: `${t.compras} ${enPlural(t.compras, 'compra')}`, Icon: Wallet },
    { titulo: 'Compra promedio', valor: formatCurrency(t.compras > 0 ? t.total / t.compras : 0), detalle: 'Por compra', Icon: Receipt },
    { titulo: 'Última compra', valor: t.ultima ? fechaConAnio(t.ultima) : 'Ninguna', detalle: t.ultima ? 'Fecha de recepción' : 'Este año', Icon: CalendarCheck },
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
  veCostos: boolean;
  puedeEditar: boolean;
}

function ConCompras({ companyId, proveedor, puedeEditar }: ResumenProveedorProps) {
  const c = useComprasProveedor(companyId, proveedor.id);
  const productos = productosDeCompras(c.data ?? []);
  return (
    <div className="flex flex-col gap-4">
      {c.data && <TarjetasCifra cifras={cifras(c.data)} etiqueta="Cifras del proveedor" destacar={false} />}
      {c.error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {c.error}<button type="button" onClick={c.recargar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Visitadores companyId={companyId} proveedor={proveedor} puedeEditar={puedeEditar} />
          <PorLlegar companyId={companyId} proveedorId={proveedor.id} />
        </div>
        {productos.length > 0 && <ProductosPrincipales titulo="Productos que más le compra" productos={productos} maximo={PRINCIPALES} />}
      </div>
    </div>
  );
}

// Sin permiso de comprar ni siquiera se consultan los montos.
export function ResumenProveedor(p: ResumenProveedorProps) {
  if (p.veCostos) return <ConCompras {...p} />;
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <Visitadores companyId={p.companyId} proveedor={p.proveedor} puedeEditar={p.puedeEditar} />
      <PorLlegar companyId={p.companyId} proveedorId={p.proveedor.id} />
    </div>
  );
}
