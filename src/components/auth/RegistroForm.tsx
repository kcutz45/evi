/**
 * RegistroForm.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Formulario de creación de cuenta (§3, pantalla 2): nombre,
 *            correo y contraseña en un solo paso.
 *
 * POR QUÉ EXISTE: Une los campos con useZodForm (validación) y useAuth
 *            (registro). No habla con Supabase ni crea el perfil: eso
 *            lo hacen authService y el trigger handle_new_user.
 *
 * FLUJO:     registrarse → si hay sesión, /inicio. Si el proyecto de
 *            Supabase exige confirmar el correo, se muestra «Revise su correo».
 *
 * DEPENDE DE: hooks/useAuth.ts, hooks/useZodForm.ts, hooks/useSignupTracking.ts
 * USADO EN:   app/(auth)/registro/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Mail, User } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { useSignupTracking } from '@/hooks/useSignupTracking';
import { useZodForm } from '@/hooks/useZodForm';
import { borrarPendiente, guardarPendiente, leerPendiente } from '@/lib/confirmacionPendiente';
import { RUTA_INICIO, RUTA_LOGIN, navegarConRecarga } from '@/lib/routes';
import { PASSWORD_MIN_LENGTH, registroSchema } from '@/types/auth';
import { AuthHeading, FormAlert } from './AuthHeading';
import { BotonAcceso } from './BotonAcceso';
import { PasswordInput } from './PasswordInput';
import { RevisarCorreo } from './RevisarCorreo';

// Si la página se recargó mientras se leía el correo, vuelve a la pantalla del código.
function useEnvioRecordado() {
  const [enviadoA, setEnviadoA] = useState<string | null>(null);
  useEffect(() => setEnviadoA(leerPendiente()?.correo ?? null), []);
  return {
    enviadoA,
    recordarEnvio: (correo: string) => { guardarPendiente(correo); setEnviadoA(correo); },
    olvidarEnvio: () => { borrarPendiente(); setEnviadoA(null); },
  };
}

export function RegistroForm() {
  const { registrarse } = useAuth();
  const segundosTranscurridos = useSignupTracking('registro');
  const form = useZodForm(registroSchema, { nombre: '', correo: '', contrasena: '' });
  const [aviso, setAviso] = useState<string | null>(null);
  const { enviadoA, recordarEnvio, olvidarEnvio } = useEnvioRecordado();
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const datos = form.enviar();
    if (!datos) return;
    setAviso(null);
    setIsSending(true);
    const resultado = await registrarse(datos, segundosTranscurridos());
    setIsSending(false);
    if (!resultado.ok) return setAviso(resultado.error);
    if (resultado.requiereConfirmacion) return recordarEnvio(datos.correo);
    navegarConRecarga(RUTA_INICIO);
  };

  if (enviadoA) return <RevisarCorreo correo={enviadoA} onVolver={olvidarEnvio} />;
  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <AuthHeading title="Crear cuenta" subtitle="Paso 1 de 2. Luego registrará su empresa." />
      <Input label="Nombre" autoComplete="name" icon={<User size={17} />} value={form.valores.nombre}
        error={form.errores.nombre} onChange={(e) => form.cambiar('nombre', e.target.value)}
        onBlur={() => form.salir('nombre')} />
      <Input label="Correo electrónico" type="email" inputMode="email" autoComplete="email"
        icon={<Mail size={17} />} placeholder="nombre@correo.com" value={form.valores.correo}
        error={form.errores.correo} onChange={(e) => form.cambiar('correo', e.target.value)}
        onBlur={() => form.salir('correo')} />
      <PasswordInput label="Contraseña" autoComplete="new-password" value={form.valores.contrasena}
        hint={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`} error={form.errores.contrasena}
        onChange={(e) => form.cambiar('contrasena', e.target.value)} onBlur={() => form.salir('contrasena')} />
      <FormAlert message={aviso} />
      <BotonAcceso enviando={isSending}>{isSending ? 'Creando cuenta…' : 'Crear cuenta'}</BotonAcceso>
      <RegistroFooter />
    </form>
  );
}

function RegistroFooter() {
  return (
    <>
      <p className="text-center text-sm text-muted">
        ¿Ya tiene una cuenta?{' '}
        <Link href={RUTA_LOGIN} className="font-semibold text-primary">Iniciar sesión</Link>
      </p>
      <p className="text-center text-xs text-muted-soft">No se solicita tarjeta de crédito.</p>
    </>
  );
}
