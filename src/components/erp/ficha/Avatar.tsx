/**
 * Avatar.tsx
 *
 * PROPÓSITO:  Círculo con las iniciales de una persona o negocio.
 * POR QUÉ EXISTE: Ayuda a reconocer a cada cliente en la lista y en su ficha.
 * DEPENDE DE: lib/cuentasDispositivo.ts (iniciales)
 * USADO EN:   components/erp/clientes/TarjetaCliente.tsx, ficha/PerfilCliente.tsx
 */
import { cn } from '@/lib/cn';
import { iniciales } from '@/lib/cuentasDispositivo';

export function Avatar({ nombre, grande = false }: { nombre: string; grande?: boolean }) {
  return (
    <span aria-hidden className={cn('grid flex-none place-items-center rounded-full bg-primary-soft font-semibold text-primary dark:text-dark', grande ? 'size-12 text-base md:size-14 md:text-lg' : 'size-10 text-sm')}>
      {iniciales(nombre)}
    </span>
  );
}
