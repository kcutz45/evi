/**
 * RevisarCorreo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Revise su correo»: escribir el código recibido, pedir otro o
 *            corregir la dirección. Al confirmar, entra a la app.
 *
 * POR QUÉ EXISTE: Con un enlace había que salir de la app y volver, y en
 *            algunos correos no abría (dueño, 27-dic-2026).
 *
 * DEPENDE DE: hooks/useConfirmacion.ts, ./AvisoCuenta.tsx
 * USADO EN:   components/auth/RegistroForm.tsx, LoginPantalla.tsx, EnlaceVencido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { MailCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useConfirmacion } from '@/hooks/useConfirmacion';
import { cn } from '@/lib/cn';
import { RUTA_INICIO, navegarConRecarga } from '@/lib/routes';
import { FormAlert } from './AuthHeading';
import { AvisoCuenta } from './AvisoCuenta';
import { BotonAcceso } from './BotonAcceso';

interface RevisarCorreoProps {
  correo: string;
  onVolver: () => void;
}

// Supabase permite códigos de 6 a 10 dígitos según su configuración.
const MIN_DIGITOS = 6;
const MAX_DIGITOS = 10;
const ENLACE = 'inline-flex min-h-11 items-center rounded-tile px-3 text-sm font-semibold text-primary disabled:text-muted dark:text-dark';

function CampoCodigo({ valor, conError, onCambiar }: { valor: string; conError: boolean; onCambiar: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium text-dark">
      Código de confirmación
      <input value={valor} onChange={(e) => onCambiar(e.target.value.replace(/\D/g, '').slice(0, MAX_DIGITOS))}
        inputMode="numeric" autoComplete="one-time-code" autoFocus aria-invalid={conError} placeholder="000000"
        className={cn('tabular h-14 w-full rounded-tile bg-surface text-center text-2xl font-semibold tracking-[0.3em] text-dark outline-none ring-1 placeholder:text-muted-faint focus:ring-2 focus:ring-primary',
          conError ? 'ring-gold-dark motion-safe:animate-sacudir' : 'ring-line')} />
    </label>
  );
}

export function RevisarCorreo({ correo, onVolver }: RevisarCorreoProps) {
  const { espera, enviando, confirmando, error, reenviar, confirmar } = useConfirmacion(correo);
  const [codigo, setCodigo] = useState('');
  const [entrando, setEntrando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (codigo.length < MIN_DIGITOS || confirmando) return;
    if (!(await confirmar(codigo))) return;
    setEntrando(true);
    navegarConRecarga(RUTA_INICIO);
  };
  const ocupado = confirmando || entrando;
  return (
    <AvisoCuenta Icon={MailCheck} titulo="Revise su correo"
      texto={`Ingrese el código que enviamos a ${correo}. Si no lo encuentra, revise el correo no deseado o solicite otro.`}>
      <form onSubmit={(e) => void enviar(e)} noValidate className="flex flex-col gap-4">
        <CampoCodigo valor={codigo} conError={Boolean(error)} onCambiar={setCodigo} />
        <FormAlert message={error} />
        <BotonAcceso enviando={ocupado} inactivo={codigo.length < MIN_DIGITOS}>{ocupado ? 'Confirmando…' : 'Confirmar cuenta'}</BotonAcceso>
      </form>
      <div className="flex flex-wrap justify-center gap-x-2">
        <button type="button" disabled={espera > 0 || enviando} onClick={() => void reenviar()} className={cn(ENLACE, 'tabular')}>
          {enviando ? 'Enviando…' : espera > 0 ? `Reenviar en ${espera} s` : 'Enviar otro código'}
        </button>
        <button type="button" onClick={onVolver} className={ENLACE}>Usar otro correo</button>
      </div>
    </AvisoCuenta>
  );
}
