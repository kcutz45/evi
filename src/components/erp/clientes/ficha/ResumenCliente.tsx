/**
 * ResumenCliente.tsx
 *
 * PROPÓSITO:  Primera pestaña de la ficha: cómo compra, sus productos
 *             principales y actividad reciente.
 * POR QUÉ EXISTE: Responde lo que se consulta de un cliente sin cambiar de pestaña.
 * DEPENDE DE: hooks/useComprasCliente.ts, lib/actividadCliente.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 */
'use client';

import { useComprasCliente } from '@/hooks/useComprasCliente';
import { actividadReciente } from '@/lib/actividadCliente';
import { cn } from '@/lib/cn';
import { productosDeCompras } from '@/lib/historialCompras';
import type { EstadoCuenta } from '@/types/clientes';
import { EsqueletoLista } from '../../EsqueletoLista';
import { ProductosPrincipales } from '../../ficha/ProductosPrincipales';
import { ActividadCliente } from './ActividadCliente';
import { HabitosCliente } from './HabitosCliente';

const MAXIMO = 5;

export function ResumenCliente({ companyId, estado }: { companyId: string; estado: EstadoCuenta }) {
  const c = useComprasCliente(companyId, estado.cliente.id);
  const productos = productosDeCompras(c.data ?? []);
  return (
    <div className="flex flex-col gap-4">
      {c.error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {c.error}<button type="button" onClick={c.recargar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      {!c.data && !c.error && <EsqueletoLista />}
      {c.data && <HabitosCliente compras={c.data} />}
      <div className={cn('grid grid-cols-1 gap-4', productos.length > 0 && 'lg:grid-cols-2')}>
        {productos.length > 0 && <ProductosPrincipales titulo="Productos que más compra" productos={productos} maximo={MAXIMO} />}
        {c.data && <ActividadCliente actividad={actividadReciente(c.data, estado.abonos, MAXIMO)} />}
      </div>
    </div>
  );
}
