/**
 * ListaDia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que toca hacer en un día, en línea de tiempo, con el feriado
 *            si lo es.
 *
 * POR QUÉ EXISTE: La usan el bloque del Dashboard y el calendario abierto.
 *
 * DEPENDE DE: ./EventoCalendario.tsx
 * USADO EN:   ./BloqueCalendario.tsx, ./HojaCalendario.tsx
 * ---------------------------------------------------------------
 */
import { Button } from '@/components/ui/Button';
import type { DiaDelCalendario } from '@/lib/calendarioDia';
import { AvisoFestivo, RenglonEvento } from './EventoCalendario';

const MAX_EN_BLOQUE = 3;

export function ListaDia({ dia, hoy, onVerTodos }: { dia: DiaDelCalendario; hoy: string; onVerTodos?: () => void }) {
  const visibles = onVerTodos ? dia.eventos.slice(0, MAX_EN_BLOQUE) : dia.eventos;
  const resto = dia.eventos.length - visibles.length;
  const sigue = dia.eventos.find((e) => !e.hecho)?.id;
  return (
    <div className="flex flex-col gap-2">
      {dia.festivo && <AvisoFestivo nombre={`Feriado: ${dia.festivo}`} className="px-3 py-2.5 text-sm" />}
      {dia.eventos.length === 0 && <p className="py-3 text-center text-sm text-muted">Sin pendientes este día.</p>}
      <ul key={dia.fecha} className="flex flex-col empty:hidden">{visibles.map((e, i) => <RenglonEvento key={e.id} e={e} hoy={hoy} orden={i} sigue={e.id === sigue} />)}</ul>
      {resto > 0 && <Button variant="soft" onClick={onVerTodos}>Ver {resto} más</Button>}
    </div>
  );
}
