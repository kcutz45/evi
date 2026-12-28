/**
 * AjustesImpresora.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir el papel y las copias de los tickets, e imprimir una prueba.
 *
 * POR QUÉ EXISTE: Va dentro de la ventana que ya está abierta: dos ventanas encimadas se
 *            cerrarían juntas con Esc.
 *
 * DEPENDE DE: hooks/useAjustesImpresion.ts, impresion/PruebaImpresion.tsx
 * USADO EN:   impresion/LineaImpresion.tsx, impresion/HojaImpresora.tsx
 * ---------------------------------------------------------------
 */
import { Printer } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useAjustesImpresion } from '@/hooks/useAjustesImpresion';
import { COPIAS, PAPELES, textoCopias, textoPapel } from '@/lib/ajustesImpresion';
import { cn } from '@/lib/cn';
import { PruebaImpresion } from './PruebaImpresion';

interface OpcionesProps<T extends number> {
  titulo: string;
  opciones: readonly T[];
  elegida: T;
  texto: (o: T) => string;
  onElegir: (o: T) => void;
}

function Opciones<T extends number>({ titulo, opciones, elegida, texto, onElegir }: OpcionesProps<T>) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-dark">{titulo}</span>
      <div role="group" aria-label={titulo} className="flex rounded-tile bg-track p-0.5">
        {opciones.map((o) => (
          <button key={o} type="button" aria-pressed={o === elegida} aria-label={texto(o)} onClick={() => onElegir(o)}
            className={cn('tabular min-h-11 min-w-11 rounded-tile px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-9',
              o === elegida ? 'bg-surface text-dark shadow-card' : 'text-muted hover:text-dark')}>
            {titulo === 'Copias' ? o : texto(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AjustesImpresora() {
  const { papel, copias, cambiar } = useAjustesImpresion();
  const [probando, setProbando] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <Opciones titulo="Papel" opciones={PAPELES} elegida={papel} texto={textoPapel} onElegir={(p) => cambiar({ papel: p })} />
      <Opciones titulo="Copias" opciones={COPIAS} elegida={copias} texto={textoCopias} onElegir={(c) => cambiar({ copias: c })} />
      <Button variant="soft" icon={<Printer size={16} aria-hidden />} onClick={() => setProbando(true)}>Imprimir prueba</Button>
      <p className="text-xs text-muted">Se guarda en este dispositivo. Al imprimir, elija la impresora de tickets y el mismo papel.</p>
      {probando && <PruebaImpresion papel={papel} onFin={() => setProbando(false)} />}
    </div>
  );
}
