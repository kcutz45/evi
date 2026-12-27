/**
 * EnlaceVencido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El enlace de confirmación venció o ya se usó: ingresar, o
 *            pedir otro escribiendo el correo.
 *
 * POR QUÉ EXISTE: Algunos correos abren los enlaces solos para revisarlos;
 *            la cuenta queda confirmada y el segundo toque ya no sirve.
 *
 * DEPENDE DE: hooks/useReenvioCorreo.ts, hooks/useZodForm.ts, ./AvisoCuenta.tsx
 * USADO EN:   app/(auth)/cuenta-confirmada/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Mail, MailWarning } from 'lucide-react';
import type { FormEvent } from 'react';
import { Input } from '@/components/ui/Input';
import { useReenvioCorreo } from '@/hooks/useReenvioCorreo';
import { useZodForm } from '@/hooks/useZodForm';
import { RUTA_LOGIN } from '@/lib/routes';
import { recuperarSchema } from '@/types/auth';
import { FormAlert } from './AuthHeading';
import { AvisoCuenta } from './AvisoCuenta';
import { BotonAcceso } from './BotonAcceso';

export function EnlaceVencido() {
  const form = useZodForm(recuperarSchema, { correo: '' });
  const { espera, enviando, error, reenviar } = useReenvioCorreo(false);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const datos = form.enviar();
    if (datos) void reenviar(datos.correo);
  };
  return (
    <AvisoCuenta Icon={MailWarning} tono="gold" titulo="El enlace ya no es válido"
      texto="Venció o ya fue utilizado. Si ya lo había abierto, su cuenta puede estar confirmada: intente ingresar.">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
        <Input label="Correo electrónico" type="email" inputMode="email" autoComplete="email" icon={<Mail size={17} />}
          placeholder="nombre@correo.com" value={form.valores.correo} error={form.errores.correo}
          onChange={(e) => form.cambiar('correo', e.target.value)} />
        <FormAlert message={error} />
        {espera > 0 && <p role="status" className="text-center text-sm text-muted">Si la cuenta está pendiente, recibirá un enlace nuevo.</p>}
        <BotonAcceso enviando={enviando} inactivo={espera > 0}>
          {enviando ? 'Enviando…' : espera > 0 ? `Reenviar en ${espera} s` : 'Enviar enlace nuevo'}
        </BotonAcceso>
      </form>
      <a href={RUTA_LOGIN} className="inline-flex min-h-11 items-center self-center px-3 text-sm font-semibold text-primary dark:text-dark">Ingresar</a>
    </AvisoCuenta>
  );
}
