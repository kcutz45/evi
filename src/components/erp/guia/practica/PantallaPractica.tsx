/**
 * PantallaPractica.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La práctica guiada: un paso a la vez, del primer producto a la
 *            primera venta, y al final lo que cambió en el negocio.
 *
 * POR QUÉ EXISTE: Una empresa nueva debe entender cómo se conectan los
 *            módulos antes de usar sus datos (dueño, 27-dic-2026).
 *
 * DEPENDE DE: hooks/usePractica.ts, ./PasosPractica.tsx, RielPasos
 * USADO EN:   app/(erp)/guia/practica/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, FlaskConical, RotateCcw, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { usePractica } from '@/hooks/usePractica';
import { formatCurrency } from '@/lib/formatCurrency';
import { cuentasPractica, PASOS_PRACTICA, type DatosPractica } from '@/lib/practica';
import { RUTA_GUIA } from '@/lib/routes';
import { BarraAccionesPaso } from '../../BarraAccionesPaso';
import { ENTRA_PASO } from '../../movimiento';
import { RielPasos } from '../../RielPasos';
import { SeccionErp } from '../../SeccionErp';
import { camposDelPaso, CuentaPractica, PasoPractica } from './PasosPractica';

const ENLACE = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:min-h-0';

function Resultado({ datos, onRepetir }: { datos: DatosPractica; onRepetir: () => void }) {
  const c = cuentasPractica(datos);
  return (
    <div className="pb-5 md:pb-6">
      <SeccionErp Icon={CheckCircle2} tono="mint" titulo="Práctica completa" ayuda="Esto cambió en el negocio con una compra y una venta.">
        <CuentaPractica filas={[
          { texto: 'Inventario: entraron, se vendieron y quedan', valor: `${c.entraron} − ${c.entraron - c.quedan} = ${c.quedan}` },
          { texto: 'Caja: efectivo inicial más la venta', valor: `${formatCurrency(c.fondo)} + ${formatCurrency(c.venta)} = ${formatCurrency(c.enCaja)}` },
          { texto: 'Ganancia de la venta', valor: formatCurrency(c.ganancia), fuerte: true },
        ]} />
        <p className="text-sm text-muted">Al salir, estos datos se borran. Ahora puede registrar su primer producto real.</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href={RUTA_GUIA} className={`${ENLACE} bg-fuerte text-fuerte-ink hover:bg-fuerte-soft`}>Comenzar con mis datos</Link>
          <button type="button" onClick={onRepetir} className={`${ENLACE} text-dark ring-1 ring-line hover:bg-track`}><RotateCcw size={15} aria-hidden /> Repetir práctica</button>
        </div>
      </SeccionErp>
    </div>
  );
}

function Encabezado() {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">Guía de inicio</p>
          <h1 className="text-2xl font-semibold tracking-tight">Práctica guiada</h1>
        </div>
        <Link href={RUTA_GUIA} className={`${ENLACE} flex-none text-muted ring-1 ring-line hover:text-dark`}><X size={16} aria-hidden /> Cerrar</Link>
      </div>
      <p role="note" className="flex items-start gap-2.5 rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">
        <FlaskConical size={18} className="mt-px flex-none" aria-hidden />
        Esto es una prueba para conocer los módulos. Nada se guarda: al cerrarla, se borra.
      </p>
    </header>
  );
}

export function PantallaPractica({ ejemplo }: { ejemplo: DatosPractica }) {
  const p = usePractica(ejemplo);
  const terminada = p.paso === PASOS_PRACTICA.length - 1;
  return (
    <div className="flex flex-col gap-5">
      <Encabezado />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_1fr]">
        <aside className="lg:sticky lg:top-0 lg:self-start"><RielPasos pasos={PASOS_PRACTICA} actual={p.paso} hecho={p.hecho} onIr={p.irA} /></aside>
        <div className="rounded-sheet bg-surface px-5 pt-5 shadow-card ring-1 ring-line md:px-6 md:pt-6">
          <div key={p.paso} className={ENTRA_PASO}>
            {terminada ? <Resultado datos={p.datos} onRepetir={p.reiniciar} /> : (
              <form onSubmit={(e) => { e.preventDefault(); p.seguir(); }} className="flex flex-col gap-3 pb-4">
                <PasoPractica paso={p.paso} datos={p.datos} errores={p.errores} ejemplo={ejemplo} onCambiar={p.cambiar} />
                <button type="button" onClick={() => p.llenar(camposDelPaso(p.paso))} className={`${ENLACE} self-start text-primary hover:bg-track dark:text-dark`}>
                  <Sparkles size={15} aria-hidden /> Llenar con un ejemplo
                </button>
                {/* Enter en cualquier campo sigue al próximo paso. */}
                <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>Seguir</button>
              </form>
            )}
          </div>
          {!terminada && <BarraAccionesPaso textoSeguir={PASOS_PRACTICA[p.paso + 1]?.ir ?? 'Seguir'} puedeVolver={p.paso > 0} onAtras={p.atras} onSeguir={p.seguir} />}
        </div>
      </div>
    </div>
  );
}
