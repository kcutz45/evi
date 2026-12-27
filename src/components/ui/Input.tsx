/**
 * Input.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campo de texto con etiqueta, ícono y mensaje de error.
 *
 * POR QUÉ EXISTE: §3 pantalla 2 — los errores van bajo cada campo y
 *            en dorado, nunca en rojo. Centralizarlo evita que alguien
 *            use text-red-500 "solo esta vez".
 *
 * NOTA:      forwardRef permite conectarlo a react-hook-form después.
 * ---------------------------------------------------------------
 */
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { useFocoConMouse } from '@/hooks/useFocoConMouse';
import { cn } from '@/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  // Elemento a la derecha del campo (ej. botón "ver contraseña").
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, trailing, className, id, autoFocus = false, ...rest },
  ref,
) {
  const campo = useFocoConMouse(autoFocus, ref);
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  const hasMessage = Boolean(message);

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {label && <label htmlFor={inputId} className="text-xs font-medium text-dark">{label}</label>}
      <div
        className={cn(
          // 44 px hasta PC (se toca con el dedo); el input estira todo el alto para que el toque caiga en él.
          'flex h-11 items-center gap-2 rounded-tile bg-surface px-3.5 ring-1 ring-line transition-shadow lg:h-10',
          'focus-within:ring-2 focus-within:ring-fuerte',
          error && 'ring-gold-dark focus-within:ring-gold-dark',
        )}
      >
        {icon && <span className="flex-none text-muted-faint">{icon}</span>}
        <input
          ref={campo}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(
            'min-w-0 flex-1 self-stretch bg-transparent text-base lg:text-sm font-normal text-dark outline-none',
            'placeholder:text-muted-soft',
            className,
          )}
          {...rest}
        />
        {trailing}
      </div>
      <InputMessage id={messageId} message={message} isError={Boolean(error)} />
    </div>
  );
});

// Mensaje bajo el campo: dorado si es error, gris si es una ayuda.
function InputMessage({ id, message, isError }: { id: string; message?: string; isError: boolean }) {
  if (!message) return null;
  return (
    <span id={id} className={cn('text-xs', isError ? 'font-medium text-gold-dark' : 'font-normal text-muted-soft')}>
      {message}
    </span>
  );
}
