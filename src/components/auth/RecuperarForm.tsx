/**
 * RecuperarForm.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: "¿Olvidaste tu contraseña?": se escribe el correo y EVI
 *            manda un enlace para poner una nueva.
 *
 * POR QUÉ EXISTE: Sin esto, quien olvida la contraseña pierde la cuenta
 *            (o hay que cambiarla a mano en Supabase). El mensaje de
 *            éxito es el mismo exista o no el correo: así no se revela
 *            quién tiene cuenta.
 *
 * DEPENDE DE: hooks/useRecuperacion.ts, hooks/useZodForm.ts
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { MailCheck, Mail } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useRecuperacion } from '@/hooks/useRecuperacion';
import { useZodForm } from '@/hooks/useZodForm';
import { RUTA_LOGIN } from '@/lib/routes';
import { recuperarSchema } from '@/types/auth';
import { AuthHeading, FormAlert } from './AuthHeading';
import { BotonAcceso } from './BotonAcceso';

export function RecuperarForm({ enlaceVencido }: { enlaceVencido: boolean }) {
  const form = useZodForm(recuperarSchema, { correo: '' });
  const recuperacion = useRecuperacion();
  const [enviadoA, setEnviadoA] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const datos = form.enviar();
    if (datos && (await recuperacion.pedirEnlace(datos.correo))) setEnviadoA(datos.correo);
  };

  if (enviadoA) return <EnlaceEnviado correo={enviadoA} />;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <AuthHeading title="Recuperar contraseña" subtitle="Ingrese su correo y le enviaremos un enlace para definir una nueva contraseña." />
      <FormAlert message={enlaceVencido ? 'El enlace venció o ya fue utilizado. Solicite uno nuevo.' : null} />
      <Input label="Correo electrónico" type="email" inputMode="email" autoComplete="email" autoFocus
        icon={<Mail size={17} />} placeholder="nombre@correo.com" value={form.valores.correo}
        error={form.errores.correo} onChange={(e) => form.cambiar('correo', e.target.value)}
        onBlur={() => form.salir('correo')} />
      <FormAlert message={recuperacion.error} />
      <BotonAcceso enviando={recuperacion.enviando}>
        {recuperacion.enviando ? 'Enviando…' : 'Enviar enlace'}
      </BotonAcceso>
      <VolverAlLogin />
    </form>
  );
}

function EnlaceEnviado({ correo }: { correo: string }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-mint-soft text-mint-dark">
        <MailCheck size={38} aria-hidden />
      </span>
      <AuthHeading title="Revise su correo" subtitle={`Si ${correo} tiene una cuenta en EVI, recibirá un enlace para definir una nueva contraseña. Puede tardar unos minutos; revise también la carpeta de correo no deseado.`} />
      <VolverAlLogin />
    </div>
  );
}

function VolverAlLogin() {
  return (
    <p className="text-center text-sm text-muted">
      <Link href={RUTA_LOGIN} className="font-semibold text-primary">Volver a iniciar sesión</Link>
    </p>
  );
}
