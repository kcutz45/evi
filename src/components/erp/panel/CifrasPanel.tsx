/**
 * CifrasPanel.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primera fila del Panel: de 1 a 4 tarjetas de cifras según
 *            el permiso del rol (Ventas de hoy, Dinero disponible,
 *            Recibido hoy y Por pagar), sin mini-gráficas ni %.
 *
 * POR QUÉ EXISTE: En celular (375 px) va en franja horizontal deslizable
 *            para que la primera cifra se vea sin desplazarse. Solo una
 *            tarjeta («Ventas de hoy») resalta sutilmente.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/panelGadgets.ts, lib/panelHoy.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { HandCoins, PackageCheck, TrendingUp, Wallet, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { comparacionEnPalabras } from '@/lib/panelGadgets';
import type { PanelHoy } from '@/lib/panelHoy';
import { RUTA_COMPRAS, RUTA_CUENTAS_DINERO, RUTA_POR_PAGAR, RUTA_REPORTES_ERP } from '@/lib/routes';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

interface TarjetaDato {
  clave: string;
  titulo: string;
  valor: number;
  detalle: string;
  apoyo?: string;
  href: string;
  Icon: LucideIcon;
  destacada?: boolean;
  alerta?: boolean;
}

function tarjetaVentas(data: PanelHoy): TarjetaDato | null {
  const v = data.ventas;
  if (!v) return null;
  const cmp = comparacionEnPalabras(v.hoy, v.ayer_a_esta_hora, 'ayer a esta hora');
  const conteo = v.ventas_hoy === 1 ? '1 venta hoy' : `${v.ventas_hoy} ventas hoy`;
  return {
    clave: 'ventas', titulo: 'Ventas de hoy', valor: v.hoy,
    detalle: cmp.texto, apoyo: cmp.pct ? `${cmp.pct} · ${conteo}` : conteo,
    href: RUTA_REPORTES_ERP, Icon: TrendingUp, destacada: true,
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
  return { clave: 'recibido', titulo: 'Recibido hoy', valor: r.total, detalle, href: RUTA_COMPRAS, Icon: PackageCheck };
}

function tarjetaPorPagar(data: PanelHoy): TarjetaDato | null {
  const t = data.tareas;
  if (t.deuda_total === undefined) return null;
  const semana = t.pagos_semana_monto ?? 0;
  const vencidas = t.pagos_vencidos ?? 0;
  const detalle = semana > 0 ? `${formatCurrency(semana)} esta semana` : 'Sin pagos esta semana';
  return {
    clave: 'por_pagar', titulo: 'Por pagar', valor: t.deuda_total, detalle,
    apoyo: vencidas > 0 ? `${vencidas} ${vencidas === 1 ? 'vencida' : 'vencidas'}` : undefined,
    href: RUTA_POR_PAGAR, Icon: HandCoins, alerta: vencidas > 0,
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
        'group flex min-h-11 min-w-[14rem] flex-1 shrink-0 snap-start flex-col gap-1 rounded-card p-3.5 shadow-card ring-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-w-0',
        osc ? 'bg-fuerte text-fuerte-ink ring-fuerte hover:bg-fuerte-soft'
          : t.alerta ? 'bg-gold-soft text-gold-ink ring-gold-dark/30 hover:bg-gold-soft/80'
            : 'bg-surface text-dark ring-line hover:bg-light/60',
      )}>
      <div className="flex items-center justify-between gap-2">
        <span className={cn('text-xs font-medium', osc ? 'opacity-80' : t.alerta ? 'text-gold-ink' : 'text-muted')}>{t.titulo}</span>
        <t.Icon size={16} className={cn('flex-none', osc ? 'opacity-75' : t.alerta ? 'text-gold-dark' : 'text-muted')} aria-hidden />
      </div>
      <p className="tabular whitespace-nowrap text-xl font-semibold leading-tight tracking-tight lg:text-2xl">{formatCurrency(t.valor)}</p>
      <p className={cn('line-clamp-2 text-xs leading-snug', osc ? 'opacity-80' : t.alerta ? 'text-gold-ink/90' : 'text-muted')}>{t.detalle}</p>
      {t.apoyo && <p className={cn('text-xs leading-snug', osc ? 'opacity-65' : 'text-muted-soft')}>{t.apoyo}</p>}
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
