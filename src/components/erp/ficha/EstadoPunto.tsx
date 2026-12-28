/**
 * EstadoPunto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un estado en texto con su punto de color («• Al día»).
 *
 * POR QUÉ EXISTE: Texto con punto, no pastilla (docs/REFERENCIAS_DISENO.md, 28-dic-2026).
 *
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   clientes/EstadoCliente.tsx, productos/ficha/PerfilProducto.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';

export function EstadoPunto({ texto, punto, atender = false }: { texto: string; punto: string; atender?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', atender ? 'text-gold-ink' : 'text-muted')}>
      <span aria-hidden className={cn('size-2 flex-none rounded-full', punto)} />{texto}
    </span>
  );
}
