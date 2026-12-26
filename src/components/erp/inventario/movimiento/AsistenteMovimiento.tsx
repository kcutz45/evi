/**
 * AsistenteMovimiento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar un ajuste, una merma o un traslado paso a paso:
 *            ¿qué pasó?, ¿por qué?, ¿dónde?, productos y revisar.
 *
 * POR QUÉ EXISTE: Fase 3. En una sola pantalla con todo junto la gente
 *            se confundía. Mismo patrón que "Nuevo producto": riel de
 *            pasos a la izquierda (arriba en el celular) y "Seguir"
 *            abajo. Solo pinta: el estado vive en
 *            hooks/useMovimientoInventario.ts.
 *
 * USADO EN:   app/(erp)/inventario/movimiento/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { FormaMovimiento } from '@/hooks/useMovimientoInventario';
import { cn } from '@/lib/cn';
import { TITULO_PASO } from '@/lib/guiaMovimiento';
import { NOMBRE_MOVIMIENTO } from '@/lib/movimientoInventario';
import { RUTA_INVENTARIO } from '@/lib/routes';
import type { DatosInventario, TipoMovimiento } from '@/types/inventario';
import { BarraAccionesPaso } from '../../BarraAccionesPaso';
import { ENTRA_PASO } from '../../movimiento';
import { RielPasos } from '../../RielPasos';
import { PasoDonde, PasoPorQue, PasoQuePaso } from './PasosInicio';
import { PasoProductos } from './PasoProductos';
import { PasoRevisar } from './PasoRevisar';

interface AsistenteMovimientoProps {
  datos: DatosInventario;
  forma: FormaMovimiento;
  // Los tipos que el rol puede hacer.
  tipos: TipoMovimiento[];
  onSeguir: () => void;
}

function PasoActual({ forma, datos, tipos }: Omit<AsistenteMovimientoProps, 'onSeguir'>) {
  if (forma.actual === 'tipo') return <PasoQuePaso forma={forma} tipos={tipos} />;
  if (forma.actual === 'motivo') return <PasoPorQue forma={forma} />;
  if (forma.actual === 'donde') return <PasoDonde forma={forma} datos={datos} />;
  if (forma.actual === 'productos') return <PasoProductos forma={forma} datos={datos} />;
  return <PasoRevisar forma={forma} datos={datos} />;
}

// Cada paso nuevo empieza arriba, no donde quedó el anterior.
function useArribaAlCambiar(valor: number) {
  const inicio = useRef<HTMLElement>(null);
  useEffect(() => {
    inicio.current?.scrollIntoView({ block: 'start' });
  }, [valor]);
  return inicio;
}

export function AsistenteMovimiento({ datos, forma, tipos, onSeguir }: AsistenteMovimientoProps) {
  const inicio = useArribaAlCambiar(forma.paso);
  const ultimo = forma.actual === 'revisar';
  const riel = forma.pasos.map((p) => ({ titulo: TITULO_PASO[p].nombre, ayuda: TITULO_PASO[p].ayuda }));
  return (
    <div className="flex flex-col gap-5">
      <header ref={inicio} className="flex scroll-mt-5 items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">Inventario</p>
          <h1 className="text-2xl font-semibold tracking-tight">{forma.hecho > 0 ? NOMBRE_MOVIMIENTO[forma.tipo] : 'Registrar un movimiento'}</h1>
        </div>
        <Link href={RUTA_INVENTARIO} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
          <X size={16} aria-hidden /> Cancelar
        </Link>
      </header>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_1fr]">
        <aside className="lg:sticky lg:top-0 lg:self-start">
          <RielPasos pasos={riel} actual={forma.paso} hecho={forma.hecho} onIr={forma.irA} />
        </aside>
        <div className={cn('rounded-sheet bg-surface px-5 pt-5 shadow-card ring-1 ring-line md:px-6 md:pt-6', forma.actual === 'tipo' && 'pb-5 md:pb-6')}>
          <div key={`${forma.tipo}-${forma.paso}`} className={ENTRA_PASO}>
            <PasoActual forma={forma} datos={datos} tipos={tipos} />
          </div>
          {forma.marcar && forma.falta && <p role="alert" className="mt-4 rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>}
          {forma.actual !== 'tipo' && (
            <BarraAccionesPaso textoSeguir={ultimo ? `Guardar ${NOMBRE_MOVIMIENTO[forma.tipo].toLowerCase()}` : 'Seguir'}
              puedeVolver={forma.paso > 0} enviando={forma.enviando} onAtras={forma.atras} onSeguir={onSeguir}
              nota={ultimo ? 'Al guardar no se puede deshacer.' : undefined} />
          )}
        </div>
      </div>
    </div>
  );
}
