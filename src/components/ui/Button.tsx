/**
 * Button.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón base de EVI con sus variantes de marca.
 *
 * POR QUÉ EXISTE: Las variantes se deciden por intención ("mint" =
 *            confirmar dinero, "primary" = acción principal), no por
 *            color suelto. Así nadie inventa un botón rojo.
 *
 * USADO EN:   prácticamente todas las pantallas.
 * ---------------------------------------------------------------
 */
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type ButtonVariant = 'primary' | 'mint' | 'soft' | 'ghost';
type ButtonSize = 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-fuerte text-fuerte-ink shadow-card hover:bg-fuerte-soft',
  mint: 'bg-mint text-mint-ink shadow-card hover:brightness-95',
  soft: 'bg-surface text-dark ring-1 ring-line hover:bg-track',
  ghost: 'bg-transparent text-muted hover:bg-track hover:text-dark',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-11 rounded-tile px-4 text-sm md:h-10 md:min-h-0',
  lg: 'min-h-[48px] rounded-tile px-5 text-sm',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    icon,
    className,
    children,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium tracking-normal transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
});
