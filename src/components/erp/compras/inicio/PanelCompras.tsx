/**
 * PanelCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Columna derecha de Compras (arriba en celular): el botón
 *            principal de Nueva compra, lo recibido este mes, lo que
 *            falta registrar y los accesos de compras y pagos.
 *
 * POR QUÉ EXISTE: Lo diario queda a un toque y lo pendiente en dorado.
 *            En ronda 15 se compacta para ver más en 1280×800 y se fija
 *            min-w-0 para evitar desbordamiento horizontal en 375 px.
 *
 * DEPENDE DE: lib/resumenRecepciones.ts, lib/routes.ts
 * USADO EN:   components/erp/compras/ListaCompras.tsx
 * ---------------------------------------------------------------
 */
import { CalendarClock, ChevronRight, ClipboardList, FileText, HandCoins, Landmark, PackageCheck, ShoppingBag, Truck, Users, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ResumenRecepciones } from '@/lib/resumenRecepciones';
import {
  RUTA_COMPRA_DIRECTA, RUTA_CUENTAS_DINERO, RUTA_EN_CAMINO, RUTA_FACTURAS, RUTA_NUEVA_FACTURA, RUTA_PEDIDOS, RUTA_POR_PAGAR, RUTA_PROVEEDORES, RUTA_QUE_COMPRAR, RUTA_RECIBIR,
} from '@/lib/routes';

interface PanelComprasProps {
  r: ResumenRecepciones;
  proveedores: number;
  puedeRecibir: boolean;
  puedeFacturar: boolean;
}

const entregas = (n: number) => `${n} entrega${n === 1 ? '' : 's'}`;

function Acceso({ href, Icon, titulo, ayuda }: { href: string; Icon: LucideIcon; titulo: string; ayuda: string }) {
  return (
    <Link href={href} className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-tile px-2 py-1.5 hover:bg-light lg:min-h-0">
      <span className="grid size-8 shrink-0 place-items-center rounded-tile bg-light text-muted"><Icon size={16} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold leading-tight">{titulo}</span>
        <span className="block truncate text-xs font-normal text-muted">{ayuda}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden />
    </Link>
  );
}

function Falta({ r, puedeFacturar }: Pick<PanelComprasProps, 'r' | 'puedeFacturar'>) {
  const hay = r.nFalta > 0;
  return (
    <div className={cn('rounded-tile p-2.5', hay ? 'bg-gold-soft text-gold-ink' : 'bg-light')}>
      <p className={cn('text-xs font-medium', !hay && 'text-muted')}>Falta registrar</p>
      <p className="tabular whitespace-nowrap text-xl font-semibold tracking-tight">{formatCurrency(r.falta)}</p>
      <p className="text-xs font-normal">{hay ? `${entregas(r.nFalta)} sin factura ni recibo anotado.` : 'Todo registrado.'}</p>
      {hay && puedeFacturar && (
        <Link href={RUTA_NUEVA_FACTURA} className="mt-1 inline-flex min-h-11 items-center gap-0.5 text-xs font-semibold underline-offset-2 hover:underline lg:min-h-0">
          Registrar ahora <ChevronRight size={14} aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function PanelCompras({ r, proveedores, puedeRecibir, puedeFacturar }: PanelComprasProps) {
  return (
    <aside className="flex min-w-0 flex-col gap-2.5 lg:sticky lg:top-6">
      {puedeRecibir && puedeFacturar && (
        <Link href={RUTA_COMPRA_DIRECTA} className="flex min-w-0 items-center gap-3 rounded-card bg-fuerte p-3.5 text-fuerte-ink hover:bg-fuerte-soft dark:bg-surface dark:text-dark dark:ring-1 dark:ring-line dark:hover:bg-light">
          <ShoppingBag size={24} className="shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold leading-tight">Nueva compra</span>
            <span className="block text-xs font-normal opacity-80 dark:text-muted dark:opacity-100">Registrá una compra directa con su costo, en tienda o en ruta.</span>
          </span>
          <ChevronRight size={18} className="shrink-0" aria-hidden />
        </Link>
      )}
      <div className="flex flex-col gap-2.5 rounded-card bg-surface p-3 ring-1 ring-line">
        <div>
          <p className="text-xs font-medium text-muted">Recibido este mes</p>
          <p className="tabular whitespace-nowrap text-xl font-semibold tracking-tight">{formatCurrency(r.mes)}</p>
          <p className="text-xs font-normal text-muted">{entregas(r.nMes)}</p>
        </div>
        <Falta r={r} puedeFacturar={puedeFacturar} />
      </div>
      {/* Orden preferido por el cliente (17-dic-2026): comprar, pedir, revisar en ruta, recomendar y al final recibir. */}
      <nav aria-label="Pasos de una compra" className="flex min-w-0 flex-col gap-0.5 rounded-card bg-surface p-1.5 ring-1 ring-line">
        <Acceso href={RUTA_PEDIDOS} Icon={CalendarClock} titulo="Pedidos a proveedores" ayuda="Calendario y órdenes para solicitar" />
        <Acceso href={RUTA_EN_CAMINO} Icon={Truck} titulo="En ruta" ayuda="Compras y pedidos en tránsito" />
        {puedeRecibir && <Acceso href={RUTA_QUE_COMPRAR} Icon={ClipboardList} titulo="Recomendación de compras" ayuda="Sugeridos según existencias" />}
        {puedeRecibir && <Acceso href={RUTA_RECIBIR} Icon={PackageCheck} titulo="Recibir mercadería" ayuda="Confirmá ingresos pendientes" />}
      </nav>
      <nav aria-label="Pagos y proveedores" className="flex min-w-0 flex-col gap-0.5 rounded-card bg-surface p-1.5 ring-1 ring-line">
        <Acceso href={RUTA_FACTURAS} Icon={FileText} titulo="Facturas de compra" ayuda="Comprobantes, pagos y saldos" />
        <Acceso href={RUTA_POR_PAGAR} Icon={HandCoins} titulo="Por pagar" ayuda="A quién le debés y vencimientos" />
        <Acceso href={RUTA_PROVEEDORES} Icon={Users} titulo="Proveedores" ayuda={`${proveedores} activo${proveedores === 1 ? '' : 's'}`} />
        {puedeFacturar && <Acceso href={RUTA_CUENTAS_DINERO} Icon={Landmark} titulo="Cuentas de dinero" ayuda="Caja y bancos para pagar" />}
      </nav>
    </aside>
  );
}
