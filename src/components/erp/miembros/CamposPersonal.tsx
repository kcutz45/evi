/**
 * CamposPersonal.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Nombre, teléfono y PIN del personal de tienda que se crea
 *            sin correo.
 *
 * POR QUÉ EXISTE: HojaAgregarMiembro tiene dos formas (correo, o
 *            teléfono y PIN); estos campos son la segunda.
 *
 * DEPENDE DE: components/ui/Input, CampoPin, lib/constants.ts
 * USADO EN:   components/erp/miembros/HojaAgregarMiembro.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Smartphone, UserRound } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { MAX_LARGO_NOMBRE_PERSONAL } from '@/lib/constants';
import { CampoPin } from './CampoPin';

export interface DatosPersonal {
  nombre: string;
  telefono: string;
  pin: string;
}

interface CamposPersonalProps {
  datos: DatosPersonal;
  onCambiar: (datos: DatosPersonal) => void;
}

export function CamposPersonal({ datos, onCambiar }: CamposPersonalProps) {
  const poner = (campo: keyof DatosPersonal, valor: string) => onCambiar({ ...datos, [campo]: valor });
  return (
    <>
      <Input label="Nombre" autoComplete="off" autoFocus maxLength={MAX_LARGO_NOMBRE_PERSONAL} value={datos.nombre}
        onChange={(e) => poner('nombre', e.target.value)} placeholder="Ana López" icon={<UserRound size={16} aria-hidden />} />
      <Input label="Teléfono" type="tel" inputMode="tel" autoComplete="off" value={datos.telefono}
        onChange={(e) => poner('telefono', e.target.value)} placeholder="5555 1234" icon={<Smartphone size={16} aria-hidden />} />
      <CampoPin valor={datos.pin} onCambiar={(pin) => poner('pin', pin)} />
    </>
  );
}
