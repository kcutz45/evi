/**
 * TareasDeHoy.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque «Lo de hoy»: lista corta de tareas que llevan a su
 *            pantalla (turno, pedidos, mínimos, cobros, pagos,
 *            autorizaciones), envuelto en MarcoBloquePanel.
 *
 * POR QUÉ EXISTE: Ronda 17 (punto 89): unifica el estilo de los 6
 *            bloques, deja nombres y textos completos en 2 líneas y
 *            muestra «Todo al día.» en una línea cuando no hay tareas.
 *
 * DEPENDE DE: lib/panelHoy.ts, lib/routes.ts, MarcoBloquePanel.tsx
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { AlertCircle, ArrowUpRight, CheckCircle2, Circle } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { TareaHoy, Tono } from '@/lib/panelHoy';
import { RUTA_PENDIENTES } from '@/lib/routes';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

const ICONO: Record<Tono, { Icon: typeof Circle; clase: string }> = {
  aviso: { Icon: AlertCircle, clase: 'bg-gold-soft text-gold-ink' },
  normal: { Icon: Circle, clase: 'bg-primary-soft text-primary-dark' },
  listo: { Icon: CheckCircle2, clase: 'bg-mint-soft text-mint-ink' },
};

function conAutorizaciones(tareas: TareaHoy[], pendientes: number | null): TareaHoy[] {
  if (!pendientes) return tareas;
  const titulo = pendientes === 1 ? '1 autorización esperando respuesta' : `${pendientes} autorizaciones esperando respuesta`;
  return [{ clave: 'autorizaciones', titulo, detalle: 'Apruebe o rechace para continuar.', href: RUTA_PENDIENTES, tono: 'aviso' }, ...tareas];
}

interface TareasDeHoyProps {
  tareas: TareaHoy[];
  pendientes: number | null;
  ajuste?: ControlesAjusteBloque;
}

export function TareasDeHoy({ tareas, pendientes, ajuste }: TareasDeHoyProps) {
  const lista = conAutorizaciones(tareas, pendientes);
  return (
    <MarcoBloquePanel titulo="Lo de hoy" enlace={pendientes ? { href: RUTA_PENDIENTES, texto: 'Ver todo' } : undefined} ajuste={ajuste}>
      {lista.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-dark">
          <CheckCircle2 size={17} className="flex-none text-mint-dark" aria-hidden /> Todo al día.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {lista.map(({ clave, titulo, detalle, href, tono }) => {
            const { Icon, clase } = ICONO[tono];
            return (
              <li key={clave}>
                <Link href={href}
                  className="group flex min-h-11 items-center gap-2.5 rounded-tile px-1.5 py-2 transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <span className={cn('grid size-8 flex-none place-items-center rounded-full', clase)}><Icon size={15} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-semibold leading-snug text-dark">{titulo}</span>
                    <span className="line-clamp-2 text-xs leading-snug text-muted">{detalle}</span>
                  </span>
                  <ArrowUpRight size={15} className="flex-none text-muted-soft transition-colors group-hover:text-dark" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </MarcoBloquePanel>
  );
}
