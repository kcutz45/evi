/**
 * Gatita.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una pose fija de la mascota (PNG con fondo transparente).
 *
 * POR QUÉ EXISTE: La portada, el acceso y los estados vacíos usan la misma
 *            gatita. Aquí viven las rutas y medidas, para que cada pantalla
 *            solo diga la pose y el tamaño. Es decorativa: sin texto alterno.
 *
 * DEPENDE DE: next/image, lib/cn.ts, public/assets/mascota/
 * USADO EN:   components/landing/, components/auth/, components/erp/VacioErp.tsx,
 *             components/erp/vender/PantallaVender.tsx, components/erp/guia/PantallaGuia.tsx
 * ---------------------------------------------------------------
 */
import Image from 'next/image';
import { cn } from '@/lib/cn';

const SENTADA = { ancho: 360, alto: 420 };
const ACOSTADA = { ancho: 420, alto: 320 };

const POSES = {
  saludo: SENTADA,
  siesta: ACOSTADA,
  atenta: ACOSTADA,
  feliz: ACOSTADA,
} as const;

export type PoseGatita = keyof typeof POSES;

export function Gatita({ pose, className, prioridad = false }: { pose: PoseGatita; className?: string; prioridad?: boolean }) {
  const { ancho, alto } = POSES[pose];
  return (
    <Image src={`/assets/mascota/gatita-${pose}.png`} alt="" width={ancho} height={alto} priority={prioridad} draggable={false}
      className={cn('pointer-events-none select-none object-contain drop-shadow-md', className)} />
  );
}
