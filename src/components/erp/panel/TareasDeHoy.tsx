/**
 * TareasDeHoy.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Qué hay que hacer hoy»: una lista corta de renglones que
 *            llevan a la pantalla donde se resuelve cada cosa (turno,
 *            pedidos, mínimos, cobros, pagos, autorizaciones).
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) que al entrar se vea
 *            qué hacer, no una lista de módulos. Cada rol ve solo lo
 *            suyo: la base manda cada parte según el permiso.
 *
 * DEPENDE DE: lib/panelHoy.ts, lib/routes.ts, lib/cn.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { AlertCircle, ArrowUpRight, CheckCircle2, Circle } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { TareaHoy, Tono } from '@/lib/panelHoy';
import { RUTA_PENDIENTES } from '@/lib/routes';

const ICONO: Record<Tono, { Icon: typeof Circle; clase: string }> = {
  aviso: { Icon: AlertCircle, clase: 'bg-gold-soft text-gold-ink' },
  normal: { Icon: Circle, clase: 'bg-primary-soft text-primary-dark' },
  listo: { Icon: CheckCircle2, clase: 'bg-mint-soft text-mint-ink' },
};

function conAutorizaciones(tareas: TareaHoy[], pendientes: number | null): TareaHoy[] {
  if (!pendientes) return tareas;
  const titulo = pendientes === 1 ? '1 autorización esperando respuesta' : `${pendientes} autorizaciones esperando respuesta`;
  return [{ clave: 'autorizaciones', titulo, detalle: 'Aprobá o rechazá para que la venta o el ajuste siga.', href: RUTA_PENDIENTES, tono: 'aviso' }, ...tareas];
}

interface TareasDeHoyProps {
  tareas: TareaHoy[];
  pendientes: number | null;
}

export function TareasDeHoy({ tareas, pendientes }: TareasDeHoyProps) {
  const lista = conAutorizaciones(tareas, pendientes);
  return (
    <section aria-labelledby="titulo-tareas" className="flex flex-col gap-2.5 rounded-card bg-surface p-4 shadow-card ring-1 ring-line md:p-5">
      <h2 id="titulo-tareas" className="text-sm font-medium text-muted">Qué hay que hacer hoy</h2>
      {lista.length === 0 ? (
        <p className="flex items-center gap-2 text-sm font-normal text-dark">
          <CheckCircle2 size={18} className="text-mint-dark" aria-hidden /> Todo al día. No hay nada pendiente por ahora.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {lista.map(({ clave, titulo, detalle, href, tono }) => {
            const { Icon, clase } = ICONO[tono];
            return (
              <li key={clave}>
                <Link href={href} className="group flex min-h-[44px] items-center gap-3 rounded-tile px-2 py-2 transition-colors hover:bg-track lg:min-h-0">
                  <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', clase)}><Icon size={16} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-dark">{titulo}</span>
                    <span className="block text-xs font-normal text-muted">{detalle}</span>
                  </span>
                  <ArrowUpRight size={15} className="shrink-0 text-muted-faint transition-colors group-hover:text-dark" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
