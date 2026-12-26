/**
 * ElegirCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Seleccione su cuenta»: las personas que ya entraron en este
 *            dispositivo, cada una a un toque, y «Usar otra cuenta».
 *
 * POR QUÉ EXISTE: En la tienda el Gerente y los cajeros usan la misma
 *            computadora; cada quien toca su nombre y escribe su PIN.
 *
 * DEPENDE DE: lib/cuentasDispositivo.ts, lib/personal.ts
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight, UserRoundPlus } from 'lucide-react';
import { correoDe, iniciales, usuarioVisible, type CuentaDispositivo } from '@/lib/cuentasDispositivo';
import { AuthHeading } from './AuthHeading';

const FILA = 'flex min-h-14 w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-track focus-visible:bg-track focus-visible:outline-none';

interface ElegirCuentaProps {
  cuentas: CuentaDispositivo[];
  onElegir: (cuenta: CuentaDispositivo) => void;
  onOtra: () => void;
}

export function ElegirCuenta({ cuentas, onElegir, onOtra }: ElegirCuentaProps) {
  return (
    <div className="flex flex-col gap-4">
      <AuthHeading title="Seleccione su cuenta" subtitle="Cuentas utilizadas en este dispositivo." />
      <ul className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
        {cuentas.map((c) => (
          <li key={correoDe(c)}>
            <button type="button" onClick={() => onElegir(c)} className={FILA}>
              <span className="grid size-10 flex-none place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary dark:text-dark" aria-hidden>{iniciales(c.nombre)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{c.nombre || usuarioVisible(c)}</span>
                <span className="block truncate text-sm text-muted">{usuarioVisible(c)}</span>
              </span>
              <ChevronRight size={18} className="flex-none text-muted-faint" aria-hidden />
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={onOtra} className={FILA}>
            <span className="grid size-10 flex-none place-items-center rounded-full bg-light text-muted" aria-hidden><UserRoundPlus size={18} /></span>
            <span className="font-medium text-muted">Usar otra cuenta</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
