/**
 * ResumenCliente.tsx
 *
 * PROPÓSITO:  Primera pestaña de la ficha: cómo compra, sus productos
 *             principales, ventas por cobrar y actividad reciente.
 * POR QUÉ EXISTE: Responde lo que se consulta de un cliente sin cambiar de pestaña.
 * DEPENDE DE: hooks/useComprasCliente.ts, lib/actividadCliente.ts, ListasCuenta.tsx
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 */
'use client';

import { useComprasCliente } from '@/hooks/useComprasCliente';
import { actividadReciente } from '@/lib/actividadCliente';
import { productosDeCompras } from '@/lib/historialCompras';
import type { EstadoCuenta } from '@/types/clientes';
import { ProductosPrincipales } from '../../ficha/ProductosPrincipales';
import { VentasPendientes } from '../ListasCuenta';
import { ActividadCliente } from './ActividadCliente';
import { HabitosCliente } from './HabitosCliente';

const MAXIMO = 5;

function ConCompras({ companyId, estado }: { companyId: string; estado: EstadoCuenta }) {
  const c = useComprasCliente(companyId, estado.cliente.id);
  const productos = productosDeCompras(c.data ?? []);
  return (
    <>
      {c.error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {c.error}<button type="button" onClick={c.recargar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {c.data && <HabitosCliente compras={c.data} />}
        {productos.length > 0 && <ProductosPrincipales titulo="Productos que más compra" productos={productos} maximo={MAXIMO} />}
        <VentasPendientes ventas={estado.pendientes} />
        {c.data && <ActividadCliente actividad={actividadReciente(c.data, estado.abonos, MAXIMO)} />}
      </div>
    </>
  );
}

export function ResumenCliente({ companyId, estado }: { companyId: string; estado: EstadoCuenta }) {
  return (
    <div className="flex flex-col gap-4">
      {/* Sin permiso de ver la caja, la base solo entrega las ventas del turno propio: el historial saldría incompleto. */}
      {estado.veMontos ? <ConCompras companyId={companyId} estado={estado} /> : <VentasPendientes ventas={estado.pendientes} />}
    </div>
  );
}
