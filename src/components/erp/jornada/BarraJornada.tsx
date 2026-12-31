/**
 * BarraJornada.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La franja de arriba para marcar entrada y salida en cualquier
 *            pantalla.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): al entrar a su usuario, el
 *            empleado debe marcar. Solo la ve quien está vinculado.
 *
 * DEPENDE DE: hooks/useMiJornada.ts
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Clock } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { useMiJornada, useVigilarJornada } from '@/hooks/useMiJornada';
import { cn } from '@/lib/cn';
import { horaGT } from '@/lib/dates';
import { RUTA_MI_JORNADA } from '@/lib/routes';
import { AvisoErp } from '../AvisoErp';

export function BarraJornada({ companyId }: { companyId: string }) {
  useVigilarJornada(companyId);
  const { datos, enviando, error, aviso, falla, marcar, cerrarAviso } = useMiJornada();
  const enMiJornada = usePathname() === RUTA_MI_JORNADA;
  if (!datos) return null;
  const { entrada } = datos;
  return (
    <>
      {!enMiJornada && (
        <section aria-label="Mi jornada" className={cn('mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-tile px-3 py-1.5 ring-1 print:hidden', entrada ? 'bg-surface ring-line' : 'bg-primary-soft ring-primary')}>
          <Clock size={17} className="flex-none text-primary dark:text-dark" aria-hidden />
          <span className="min-w-0 flex-1 text-sm font-medium text-dark">{entrada ? `Entrada ${horaGT(entrada)}` : 'Marque su entrada'}</span>
          <Link href={RUTA_MI_JORNADA} className="inline-flex min-h-11 items-center px-1 text-sm font-medium text-primary dark:text-dark">Mis días</Link>
          <Button variant={entrada ? 'soft' : 'primary'} disabled={enviando} onClick={() => void marcar(entrada ? 'salida' : 'entrada')}>
            {enviando ? 'Marcando…' : entrada ? 'Marcar salida' : 'Marcar entrada'}
          </Button>
          {falla && !enviando && !error && <Link href={RUTA_MI_JORNADA} className="inline-flex min-h-11 w-full items-center text-sm font-medium text-gold-ink underline">Se marcó sin ubicación. Vea cómo permitirla.</Link>}
          {error && <p role="alert" className="w-full pb-1 text-sm font-medium text-gold-ink">{error}</p>}
        </section>
      )}
      <AvisoErp texto={aviso} onCerrar={cerrarAviso} />
    </>
  );
}
