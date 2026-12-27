/**
 * RevisarCorreo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Revise su correo»: a qué dirección se envió el enlace, volver
 *            a enviarlo y corregir la dirección.
 *
 * POR QUÉ EXISTE: Antes, al crear la cuenta solo salía un aviso sobre el
 *            formulario y no se sabía qué seguía (dueño, 27-dic-2026).
 *
 * DEPENDE DE: hooks/useReenvioCorreo.ts, ./AvisoCuenta.tsx
 * USADO EN:   components/auth/RegistroForm.tsx, LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { MailCheck } from 'lucide-react';
import type { FormEvent } from 'react';
import { useReenvioCorreo } from '@/hooks/useReenvioCorreo';
import { RUTA_LOGIN } from '@/lib/routes';
import { FormAlert } from './AuthHeading';
import { AvisoCuenta } from './AvisoCuenta';
import { BotonAcceso } from './BotonAcceso';

interface RevisarCorreoProps {
  correo: string;
  // false: entró sin haber confirmado; todavía no se le envió otro correo.
  recienEnviado: boolean;
  onVolver: () => void;
}

const ENLACE = 'inline-flex min-h-11 items-center rounded-tile px-3 text-sm font-semibold text-primary dark:text-dark';

export function RevisarCorreo({ correo, recienEnviado, onVolver }: RevisarCorreoProps) {
  const { espera, enviando, error, reenviar } = useReenvioCorreo(recienEnviado);
  const enviar = (e: FormEvent) => { e.preventDefault(); void reenviar(correo); };
  const texto = recienEnviado || espera > 0
    ? `Enviamos un enlace a ${correo}. Ábralo para confirmar su cuenta. Si no lo encuentra, revise el correo no deseado.`
    : `La cuenta ${correo} aún no está confirmada. Abra el enlace que recibió o solicite otro.`;
  return (
    <AvisoCuenta Icon={MailCheck} titulo="Revise su correo" texto={texto}>
      <FormAlert message={error} />
      <form onSubmit={enviar}>
        <BotonAcceso enviando={enviando} inactivo={espera > 0}>
          {enviando ? 'Enviando…' : espera > 0 ? `Reenviar en ${espera} s` : 'Reenviar correo'}
        </BotonAcceso>
      </form>
      <div className="flex flex-wrap justify-center gap-x-2">
        <button type="button" onClick={onVolver} className={ENLACE}>Usar otro correo</button>
        {recienEnviado && <a href={RUTA_LOGIN} className={ENLACE}>Ya confirmé</a>}
      </div>
    </AvisoCuenta>
  );
}
