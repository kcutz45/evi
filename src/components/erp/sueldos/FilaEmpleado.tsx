/**
 * FilaEmpleado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un empleado: su día (completo, medio o no vino), lo pendiente y
 *            el botón para pagarle.
 *
 * POR QUÉ EXISTE: El dueño paga cada día: marcar y pagar se hace desde la lista.
 *            Sin permiso de sueldos solo se marca; no hay montos.
 *
 * DEPENDE DE: ../Segmentado.tsx, lib/sueldos.ts
 * USADO EN:   ./PantallaSueldos.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight, CircleCheck, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatCurrency';
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/dates';
import { enDuda, resumenJornadas } from '@/lib/jornadas';
import { pagaPorDias, PARTES_DIA, pendienteDe, textoForma, textoPendiente } from '@/lib/sueldos';
import type { Empleado, ParteDia } from '@/types/sueldos';
import { Segmentado } from '../Segmentado';

interface FilaEmpleadoProps {
  e: Empleado;
  hoy: string;
  esHoy: boolean;
  onMarcar: (parte: ParteDia) => void;
  onPagar: () => void;
  onVer: () => void;
  onHoras: () => void;
  onRevisar: (fecha: string) => void;
}

function Datos({ e, hoy, onVer }: { e: Empleado; hoy: string; onVer: () => void }) {
  const pendiente = textoPendiente(e, hoy);
  const detalle = [e.puesto, e.sueldo ? `${formatCurrency(e.sueldo.monto)} ${textoForma(e.forma)}` : null].filter(Boolean).join(' · ');
  const texto = (
    <span className="min-w-0 flex-1">
      <span className="block break-words text-sm font-semibold text-dark">{e.nombre}</span>
      {detalle && <span className="tabular block text-xs text-muted">{detalle}</span>}
      {pendiente && <span className="tabular block text-xs font-medium text-gold-ink">{pendiente}</span>}
      {e.sueldo && e.sueldo.adelanto > 0 && <span className="tabular block text-xs text-muted">Adelanto por descontar {formatCurrency(e.sueldo.adelanto)}</span>}
    </span>
  );
  if (!e.sueldo) return <div className="flex min-h-11 min-w-0 flex-1 items-center">{texto}</div>;
  return (
    <button type="button" onClick={onVer} aria-label={`Ver pagos de ${e.nombre}`}
      className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-tile text-left hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      {texto}<ChevronRight size={16} className="flex-none text-muted" aria-hidden />
    </button>
  );
}

// Sus horas del día; en dorado si marcó fuera, sin ubicación o sin salida.
function Horas({ e, onHoras }: { e: Empleado; onHoras: () => void }) {
  const resumen = resumenJornadas(e.jornadas);
  const alerta = e.jornadas.some((j) => enDuda(j) || (j.sinSalida && !j.quitada));
  return (
    <button type="button" onClick={onHoras} aria-label={`Horas de ${e.nombre}${resumen ? `: ${resumen}` : ''}${alerta ? '. Revisar' : ''}`}
      className={cn('tabular inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-medium ring-1 ring-line hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', alerta ? 'text-gold-ink' : 'text-dark')}>
      <Clock size={15} aria-hidden /> {resumen ?? 'Horas'}
    </button>
  );
}

export function FilaEmpleado({ e, hoy, esHoy, onMarcar, onPagar, onVer, onHoras, onRevisar }: FilaEmpleadoProps) {
  const porDia = e.forma === 'dia';
  // Con el día sin marcar también se paga: la hoja abre con el día completo.
  const puedePagar = Boolean(e.sueldo) && esHoy && (pendienteDe(e) > 0 || (porDia && !e.diaPagado && e.parte !== '0'));
  const alDia = pagaPorDias(e.forma) ? e.diaPagado : Boolean(e.sueldo) && !e.sueldo?.periodo;
  const revisar = e.porRevisar[0];
  return (
    <li className="flex flex-col gap-2.5 px-4 py-3 md:flex-row md:items-center md:gap-4">
      <Datos e={e} hoy={hoy} onVer={onVer} />
      <div className="flex flex-wrap items-center gap-2 md:flex-none md:justify-end">
        {revisar && (
          <button type="button" onClick={() => onRevisar(revisar.fecha)} className="inline-flex min-h-11 items-center rounded-tile bg-gold-soft px-3 text-sm font-medium text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            Revisar {fechaCorta(revisar.fecha, hoy)}
          </button>
        )}
        <Horas e={e} onHoras={onHoras} />
        {alDia && <span className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-mint-ink dark:text-mint-dark"><CircleCheck size={16} aria-hidden /> {pagaPorDias(e.forma) ? 'Día pagado' : 'Al día'}</span>}
        {porDia && !e.diaPagado && (Boolean(e.sueldo) || !e.propio) && <Segmentado etiqueta={`Día de ${e.nombre}`} valor={(e.parte ?? '') as ParteDia} opciones={PARTES_DIA} onCambiar={onMarcar} />}
        {puedePagar && <Button onClick={onPagar} aria-label={`Pagar a ${e.nombre}`} className="w-full sm:w-auto">Pagar</Button>}
      </div>
    </li>
  );
}
