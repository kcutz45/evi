/**
 * Avatar.tsx
 *
 * PROPÓSITO:  Círculo con la foto o las iniciales de una persona o negocio.
 * POR QUÉ EXISTE: Ayuda a reconocer a cada cliente en la lista y en su ficha.
 * DEPENDE DE: lib/cuentasDispositivo.ts (iniciales)
 * USADO EN:   components/erp/clientes/TarjetaCliente.tsx, ficha/PerfilCliente.tsx
 */
import Image from 'next/image';
import { cn } from '@/lib/cn';
import { iniciales } from '@/lib/cuentasDispositivo';

const LADO = 56;

export function Avatar({ nombre, foto, grande = false }: { nombre: string; foto?: string | null; grande?: boolean }) {
  const lado = grande ? 'size-12 md:size-14' : 'size-10';
  if (foto) return <Image src={foto} alt="" width={LADO} height={LADO} className={cn('flex-none rounded-full bg-primary-soft object-cover', lado)} />;
  return (
    <span aria-hidden className={cn('grid flex-none place-items-center rounded-full bg-primary-soft font-semibold text-primary dark:text-dark', lado, grande ? 'text-base md:text-lg' : 'text-sm')}>
      {iniciales(nombre)}
    </span>
  );
}
