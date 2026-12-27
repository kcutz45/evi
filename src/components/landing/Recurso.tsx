/**
 * Recurso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto o equipo de la portada (PNG con fondo transparente).
 *
 * POR QUÉ EXISTE: Las tarjetas, los rubros y los módulos muestran los mismos
 *            recursos; así la ruta, la medida y la sombra se definen una vez.
 *
 * DEPENDE DE: next/image, lib/cn.ts, public/assets/recursos/
 * USADO EN:   components/landing/{Hero,PanelRubro,Modulos}.tsx
 * ---------------------------------------------------------------
 */
import Image from 'next/image';
import { cn } from '@/lib/cn';

export type NombreRecurso =
  | 'jarabe' | 'tabletas' | 'cafe' | 'frasco-cafe' | 'bebida' | 'saco-granos' | 'calzado' | 'caja-bodega' | 'ticket-pos';

const LADO = 512;

export function Recurso({ nombre, className }: { nombre: NombreRecurso; className?: string }) {
  return (
    <Image src={`/assets/recursos/${nombre}.png`} alt="" width={LADO} height={LADO}
      className={cn('object-contain drop-shadow-md', className)} />
  );
}
