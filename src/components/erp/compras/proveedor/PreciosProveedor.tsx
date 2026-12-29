/**
 * PreciosProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Precios: el último precio de cada producto, su cambio y si otro proveedor lo da más barato.
 *
 * POR QUÉ EXISTE: Es lo que se consulta al negociar con el vendedor.
 *
 * DEPENDE DE: hooks/useComprasProveedor.ts (usePreciosProveedor)
 * USADO EN:   PantallaProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { Tag } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { usePreciosProveedor } from '@/hooks/useComprasProveedor';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { coincide } from '@/lib/historialProducto';
import { rutaProducto } from '@/lib/routes';
import type { PrecioProveedor } from '@/types/historialCompras';
import { EstadoErp } from '../../EstadoErp';
import { TARJETA_FICHA } from '../../productos/ficha/estilosFicha';
import { VacioErp } from '../../VacioErp';

function Cambio({ p }: { p: PrecioProveedor }) {
  if (p.anterior === null) return null;
  const subio = p.costo > p.anterior;
  return <Badge tone={subio ? 'gold' : 'mint'}>{subio ? 'Subió' : 'Bajó'} {formatCurrency(Math.abs(p.costo - p.anterior))}</Badge>;
}

function Fila({ p }: { p: PrecioProveedor }) {
  return (
    <li className="flex items-start justify-between gap-3 py-2.5 text-sm">
      <span className="min-w-0">
        <Link href={rutaProducto(p.productoId)} className="break-words font-semibold underline-offset-2 hover:underline">{p.descripcion}</Link>
        <span className="block text-xs text-muted">{p.presentacion} · {fechaConAnio(p.fecha)}</span>
        {p.masBarato && <span className="mt-0.5 block text-xs font-medium text-gold-ink">{p.masBarato.proveedor}: {formatCurrency(p.masBarato.costo)}</span>}
      </span>
      <span className="flex flex-none flex-col items-end gap-1"><span className="font-semibold"><CifraTabla monto={p.costo} /></span><Cambio p={p} /></span>
    </li>
  );
}

export function PreciosProveedor({ companyId, proveedorId, conIva }: { companyId: string; proveedorId: string; conIva: boolean }) {
  const { data, isLoading, error, recargar } = usePreciosProveedor(companyId, proveedorId);
  const [texto, setTexto] = useState('');
  if (error) return <EstadoErp tipo="error" titulo="No fue posible cargar los precios" mensaje={error} onReintentar={recargar} />;
  if (isLoading || !data) return <EstadoErp tipo="cargando" />;
  if (data.length === 0) return <VacioErp Icon={Tag} mensaje="Sin compras a este proveedor en el último año." />;
  const hallados = data.filter((p) => coincide(`${p.descripcion} ${p.presentacion}`, texto));
  return (
    <section className={TARJETA_FICHA} aria-label="Últimos precios">
      <h2 className="font-semibold">Últimos precios{conIva && <span className="text-sm font-normal text-muted"> · con IVA incluido</span>}</h2>
      <Input label="Buscar" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Producto" />
      {hallados.length === 0 ? <VacioErp compacto mensaje="Ningún producto coincide con la búsqueda." />
        : <ul className="grid grid-cols-1 gap-x-8 lg:grid-cols-2 [&>li]:border-b [&>li]:border-line">{hallados.map((p) => <Fila key={p.clave} p={p} />)}</ul>}
    </section>
  );
}
