/**
 * CifrasPanel.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primera fila del Panel: de 1 a 4 tarjetas de cifras según
 *            el permiso del rol (Ventas de hoy, Dinero disponible,
 *            Recibido hoy y Por pagar), con su comparación.
 *
 * POR QUÉ EXISTE: En celular (375 px) va en franja horizontal deslizable
 *            para que la primera cifra se vea sin desplazarse. Solo una
 *            tarjeta («Ventas de hoy») resalta sutilmente.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/panelHoy.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { HandCoins, PackageCheck, TrendingUp, Wallet, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { variacion, type PanelHoy } from '@/lib/panelHoy';
import { RUTA_COMPRAS, RUTA_CUENTAS_DINERO, RUTA_POR_PAGAR, RUTA_VENTAS } from '@/lib/routes';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

interface TarjetaDato {
  clave: string;
  titulo: string;
  valor: number;
  detalle: string;
  // Pastilla junto al monto: cambio contra ayer o facturas vencidas.
  marca?: { texto: string; tono: 'sube' | 'aviso' };
  href: string;
  Icon: LucideIcon;
  destacada?: boolean;
}

function tarjetaVentas(data: PanelHoy): TarjetaDato | null {
  const v = data.ventas;
  if (!v) return null;
  const cambio = variacion(v.hoy, v.ayer_a_esta_hora);
  return {
    clave: 'ventas', titulo: 'Ventas de hoy', valor: v.hoy,
    detalle: `${v.ventas_hoy} ${v.ventas_hoy === 1 ? 'venta' : 'ventas'} · Ayer a esta hora: ${formatCurrency(v.ayer_a_esta_hora)}`,
    marca: cambio ? { texto: `${cambio.sube ? '↑' : '↓'} ${cambio.texto.slice(1)}`, tono: cambio.sube ? 'sube' : 'aviso' } : undefined,
    href: RUTA_VENTAS, Icon: TrendingUp, destacada: true,
  };
}

function tarjetaDinero(data: PanelHoy): TarjetaDato | null {
  const d = data.dinero;
  if (!d) return null;
  const n = d.cuentas.length;
  const detalle = d.cajaAbierta
    ? `${d.cajaAbierta.nombre} abierta · ${formatCurrency(d.cajaAbierta.esperado)} en turno`
    : n === 1 ? '1 cuenta registrada' : `${n} cuentas registradas`;
  return { clave: 'dinero', titulo: 'Dinero disponible', valor: d.total, detalle, href: RUTA_CUENTAS_DINERO, Icon: Wallet };
}

function tarjetaRecibido(data: PanelHoy): TarjetaDato | null {
  const r = data.recibido;
  if (!r) return null;
  const detalle = r.cantidad === 0 ? 'Sin entregas hoy' : r.cantidad === 1 ? '1 entrega hoy' : `${r.cantidad} entregas hoy`;
  return { clave: 'recibido', titulo: 'Mercadería recibida hoy', valor: r.total, detalle, href: RUTA_COMPRAS, Icon: PackageCheck };
}

function tarjetaPorPagar(data: PanelHoy): TarjetaDato | null {
  const t = data.tareas;
  if (t.deuda_total === undefined) return null;
  const semana = t.pagos_semana_monto ?? 0;
  const vencidas = t.pagos_vencidos ?? 0;
  const detalle = semana > 0 ? `${formatCurrency(semana)} esta semana` : 'Sin pagos esta semana';
  return {
    clave: 'por_pagar', titulo: 'Por pagar', valor: t.deuda_total, detalle,
    marca: vencidas > 0 ? { texto: `${vencidas} ${vencidas === 1 ? 'vencida' : 'vencidas'}`, tono: 'aviso' } : undefined,
    href: RUTA_POR_PAGAR, Icon: HandCoins,
  };
}

const GRID_PC: Record<number, string> = {
  1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-2 xl:grid-cols-4',
};

function TarjetaCifra({ t }: { t: TarjetaDato }) {
  const osc = Boolean(t.destacada);
  return (
    <Link href={t.href}
      className={cn(
        'group flex min-w-[16rem] flex-1 shrink-0 snap-start flex-col rounded-sheet p-4 shadow-card ring-1 transition-shadow duration-150 hover:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-w-0 md:p-5',
        osc ? 'bg-primary-soft text-dark ring-primary/15' : 'bg-surface text-dark ring-line',
      )}>
      <div className="flex items-center justify-between gap-2">
        <span className={'text-sm font-medium text-muted'}>{t.titulo}</span>
        <span className={cn('grid size-10 flex-none place-items-center rounded-full', osc ? 'bg-surface text-primary' : 'bg-primary-soft text-primary dark:text-dark')}><t.Icon size={18} aria-hidden /></span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="tabular whitespace-nowrap text-2xl font-semibold leading-tight tracking-tight 2xl:text-3xl">{formatCurrency(t.valor)}</p>
        {t.marca && (
          <span className={cn('tabular rounded-full px-2 py-0.5 text-xs font-semibold',
            t.marca.tono === 'sube' ? 'bg-mint-soft text-mint-dark' : 'bg-gold-soft text-gold-ink')}>{t.marca.texto}</span>
        )}
      </div>
      <p className={'mt-auto pt-2 text-xs leading-snug text-muted'}>{t.detalle}</p>
    </Link>
  );
}

export function CifrasPanel({ data, ajuste }: { data: PanelHoy; ajuste?: ControlesAjusteBloque }) {
  const tarjetas = [tarjetaVentas(data), tarjetaDinero(data), tarjetaRecibido(data), tarjetaPorPagar(data)].filter(
    (x): x is TarjetaDato => x !== null,
  );
  if (tarjetas.length === 0) return null;
  return (
    <MarcoBloquePanel titulo="Cifras de hoy" sinCaja ajuste={ajuste}>
      <div className={cn('flex snap-x gap-2 overflow-x-auto pb-0.5 md:grid md:gap-3 md:overflow-visible md:pb-0', GRID_PC[tarjetas.length] ?? 'md:grid-cols-2')}>
        {tarjetas.map((t) => <TarjetaCifra key={t.clave} t={t} />)}
      </div>
    </MarcoBloquePanel>
  );
}
