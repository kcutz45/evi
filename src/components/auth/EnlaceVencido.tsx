/**
 * EnlaceVencido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El enlace de un correo anterior ya no sirve: pedir un código
 *            nuevo escribiendo el correo, o ingresar.
 *
 * POR QUÉ EXISTE: Algunos correos abren los enlaces solos para revisarlos;
 *            la cuenta queda confirmada y el segundo toque ya no sirve.
 *
 * DEPENDE DE: hooks/useConfirmacion.ts, hooks/useZodForm.ts, ./RevisarCorreo.tsx
 * USADO EN:   app/(auth)/cuenta-confirmada/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Mail, MailWarning } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Input } from '@/components/ui/Input';
import { useConfirmacion } from '@/hooks/useConfirmacion';
import { useZodForm } from '@/hooks/useZodForm';
import { RUTA_LOGIN } from '@/lib/routes';
import { recuperarSchema } from '@/types/auth';
import { FormAlert } from './AuthHeading';
import { AvisoCuenta } from './AvisoCuenta';
import { BotonAcceso } from './BotonAcceso';
import { RevisarCorreo } from './RevisarCorreo';

export function EnlaceVencido() {
  const form = useZodForm(recuperarSchema, { correo: '' });
  const { espera, enviando, error, reenviar } = useConfirmacion(form.valores.correo);
  const [enviadoA, setEnviadoA] = useState<string | null>(null);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const datos = form.enviar();
    // Si a ese correo se le acaba de enviar uno, se pasa directo a escribirlo.
    if (datos && (espera > 0 || (await reenviar(datos.correo)))) setEnviadoA(datos.correo);
  };
  if (enviadoA) return <RevisarCorreo correo={enviadoA} onVolver={() => setEnviadoA(null)} />;
  return (
    <AvisoCuenta Icon={MailWarning} tono="gold" titulo="El enlace ya no es válido"
      texto="Si ya lo había abierto, su cuenta puede estar confirmada: intente ingresar. Si no, solicite un código.">
      <form onSubmit={(e) => void enviar(e)} noValidate className="flex flex-col gap-4">
        <Input label="Correo electrónico" type="email" inputMode="email" autoComplete="email" icon={<Mail size={17} />}
          placeholder="nombre@correo.com" value={form.valores.correo} error={form.errores.correo}
          onChange={(e) => form.cambiar('correo', e.target.value)} />
        <FormAlert message={error} />
        <BotonAcceso enviando={enviando}>{enviando ? 'Enviando…' : 'Enviar código'}</BotonAcceso>
      </form>
      <a href={RUTA_LOGIN} className="inline-flex min-h-11 items-center self-center px-3 text-sm font-semibold text-primary dark:text-dark">Ingresar</a>
    </AvisoCuenta>
  );
}
