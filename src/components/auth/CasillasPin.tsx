/**
 * CasillasPin.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El PIN en 6 casillas grandes. Al llenar la última avisa
 *            con onCompleto, sin tener que tocar un botón.
 *
 * POR QUÉ EXISTE: Es lo único que se escribe en un dispositivo conocido:
 *            tiene que ser rápido y verse claro. Por dentro es UN solo
 *            campo (transparente, encima de las casillas): así funcionan
 *            pegar, borrar, el teclado del celular y el lector de pantalla.
 *
 * DEPENDE DE: lib/constants.ts, lib/cn.ts
 * USADO EN:   components/auth/EntrarConPin.tsx, LoginPersonalForm.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { forwardRef, useId } from 'react';
import { DIGITOS_PIN } from '@/lib/constants';
import { cn } from '@/lib/cn';

interface CasillasPinProps {
  valor: string;
  error?: string;
  // Verificando el PIN: los puntos rebotan y el campo no acepta cambios (sin perder el foco).
  procesando?: boolean;
  autoFocus?: boolean;
  onCambiar: (pin: string) => void;
  onCompleto?: (pin: string) => void;
}

// Cada punto rebota un poco después que el anterior.
const RETRASOS = ['', '[animation-delay:90ms]', '[animation-delay:180ms]', '[animation-delay:270ms]', '[animation-delay:360ms]', '[animation-delay:450ms]'];
const POSICIONES = Array.from({ length: DIGITOS_PIN }, (_, i) => i);

export const CasillasPin = forwardRef<HTMLInputElement, CasillasPinProps>(function CasillasPin(
  { valor, error, procesando, autoFocus, onCambiar, onCompleto }, ref,
) {
  const id = useId();
  const escribir = (texto: string) => {
    if (procesando) return;
    const pin = texto.replace(/\D/g, '').slice(0, DIGITOS_PIN);
    onCambiar(pin);
    if (pin.length === DIGITOS_PIN && pin !== valor) onCompleto?.(pin);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-dark">PIN de {DIGITOS_PIN} dígitos</label>
      <div className="group relative">
        <div className={cn('grid grid-cols-6 gap-2', error && 'motion-safe:animate-sacudir')} aria-hidden>
          {POSICIONES.map((i) => (
            <span key={i} className={cn(
              'grid h-14 place-items-center rounded-tile bg-surface ring-1 ring-line transition-shadow',
              i < valor.length && 'ring-dark/40',
              i === Math.min(valor.length, DIGITOS_PIN - 1) && 'group-focus-within:ring-2 group-focus-within:ring-primary',
              error && 'ring-gold-dark',
            )}>
              {i < valor.length && <span className={cn('size-3 rounded-full', procesando ? cn('bg-primary motion-safe:animate-rebote', RETRASOS[i]) : 'bg-dark motion-safe:animate-pop')} />}
            </span>
          ))}
        </div>
        <input ref={ref} id={id} type="password" inputMode="numeric" autoComplete="current-password" autoFocus={autoFocus}
          maxLength={DIGITOS_PIN} value={valor} readOnly={procesando} onChange={(e) => escribir(e.target.value)}
          aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
          className="absolute inset-0 size-full cursor-text opacity-0" />
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-sm font-medium text-gold-dark">{error}</p>}
    </div>
  );
});
