/**
 * PanelCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Columna derecha de Compras (arriba en celular): el botón
 *            grande de recibir mercadería, lo recibido este mes, lo que
 *            falta registrar y los accesos a Compras registradas y
 *            Proveedores.
 *
 * POR QUÉ EXISTE: Lo que se hace todos los días queda a un toque y lo
 *            pendiente se ve en dorado sin tener que buscarlo. Solo pinta.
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
    <Link href={href} className="flex items-center gap-3 rounded-tile p-2 hover:bg-light">
      <span className="grid size-10 shrink-0 place-items-center rounded-tile bg-light text-muted"><Icon size={20} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{titulo}</span>
        <span className="block truncate text-xs font-normal text-muted">{ayuda}</span>
      </span>
      <ChevronRight size={18} className="text-muted" aria-hidden />
    </Link>
  );
}

function Falta({ r, puedeFacturar }: Pick<PanelComprasProps, 'r' | 'puedeFacturar'>) {
  const hay = r.nFalta > 0;
  return (
    <div className={cn('rounded-tile p-3', hay ? 'bg-gold-soft text-gold-ink' : 'bg-light')}>
      <p className={cn('text-sm font-medium', !hay && 'text-muted')}>Falta registrar</p>
      <p className="tabular whitespace-nowrap text-2xl font-semibold tracking-tight">{formatCurrency(r.falta)}</p>
      <p className="text-xs font-normal">{hay ? `${entregas(r.nFalta)} sin factura ni recibo anotado.` : 'Todo registrado.'}</p>
      {hay && puedeFacturar && (
        <Link href={RUTA_NUEVA_FACTURA} className="mt-2 inline-flex min-h-11 items-center gap-0.5 text-sm font-semibold underline-offset-2 hover:underline lg:min-h-0">
          Registrar ahora <ChevronRight size={14} aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function PanelCompras({ r, proveedores, puedeRecibir, puedeFacturar }: PanelComprasProps) {
  return (
    <aside className="flex flex-col gap-3 lg:sticky lg:top-6">
      {puedeRecibir && puedeFacturar && (
        <Link href={RUTA_COMPRA_DIRECTA} className="flex items-center gap-3 rounded-card bg-fuerte p-4 text-fuerte-ink hover:bg-fuerte-soft dark:bg-surface dark:text-dark dark:ring-1 dark:ring-line dark:hover:bg-light">
          <ShoppingBag size={28} aria-hidden />
          <span className="flex-1">
            <span className="block text-lg font-semibold">Nueva compra</span>
            <span className="block text-xs font-normal opacity-80 dark:text-muted dark:opacity-100">Registrá una compra directa con su costo, en tienda o en ruta.</span>
          </span>
          <ChevronRight size={20} aria-hidden />
        </Link>
      )}
      <div className="flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line">
        <div>
          <p className="text-sm font-medium text-muted">Recibido este mes</p>
          <p className="tabular whitespace-nowrap text-2xl font-semibold tracking-tight">{formatCurrency(r.mes)}</p>
          <p className="text-xs font-normal text-muted">{entregas(r.nMes)}</p>
        </div>
        <Falta r={r} puedeFacturar={puedeFacturar} />
      </div>
      {/* Orden preferido por el cliente (17-dic-2026): comprar, pedir, revisar en ruta, recomendar y al final recibir. */}
      <nav aria-label="Pasos de una compra" className="flex flex-col gap-1 rounded-card bg-surface p-2 ring-1 ring-line">
        <Acceso href={RUTA_PEDIDOS} Icon={CalendarClock} titulo="Pedidos a proveedores" ayuda="Calendario y órdenes para solicitar a proveedores" />
        <Acceso href={RUTA_EN_CAMINO} Icon={Truck} titulo="En ruta" ayuda="Compras y pedidos que se encuentran en tránsito" />
        {puedeRecibir && <Acceso href={RUTA_QUE_COMPRAR} Icon={ClipboardList} titulo="Recomendación de compras" ayuda="Productos sugeridos según existencias y mínimos" />}
        {puedeRecibir && <Acceso href={RUTA_RECIBIR} Icon={PackageCheck} titulo="Recibir mercadería" ayuda="Confirmá ingresos pendientes a tienda o bodega" />}
      </nav>
      <nav aria-label="Pagos y proveedores" className="flex flex-col gap-1 rounded-card bg-surface p-2 ring-1 ring-line">
        <Acceso href={RUTA_FACTURAS} Icon={FileText} titulo="Facturas de compra" ayuda="Comprobantes, pagos y saldos pendientes" />
        <Acceso href={RUTA_POR_PAGAR} Icon={HandCoins} titulo="Por pagar" ayuda="A quién le debés y fecha de vencimiento" />
        <Acceso href={RUTA_PROVEEDORES} Icon={Users} titulo="Proveedores" ayuda={`${proveedores} activo${proveedores === 1 ? '' : 's'}`} />
        {puedeFacturar && <Acceso href={RUTA_CUENTAS_DINERO} Icon={Landmark} titulo="Cuentas de dinero" ayuda="Caja y bancos para registrar pagos" />}
      </nav>
    </aside>
  );
}
