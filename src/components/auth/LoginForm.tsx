/**
 * LoginForm.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Inicio de sesión con correo y contraseña (dueños). Si algo
 *            falla, lo dice en el campo que falló.
 *
 * POR QUÉ EXISTE: Pedido del dueño (24-dic-2026): saber si el error fue
 *            el correo o la contraseña. Validación con useZodForm; el
 *            motivo del rechazo lo da hooks/useEntrar.ts.
 *
 * DEPENDE DE: hooks/useEntrar.ts, hooks/useZodForm.ts
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { Mail } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useEntrar, type CampoLogin } from '@/hooks/useEntrar';
import { useZodForm } from '@/hooks/useZodForm';
import { RUTA_RECUPERAR } from '@/lib/routes';
import { loginSchema } from '@/types/auth';
import { FormAlert } from './AuthHeading';
import { BotonAcceso } from './BotonAcceso';
import type { AlEntrar } from './MarcoCuenta';
import { PasswordInput } from './PasswordInput';

const NO_CUENTA = 'Este correo no está registrado. Verifique e intente nuevamente.';
const NO_CLAVE = 'Contraseña incorrecta. Intente nuevamente.';

export function LoginForm({ onEntro, onSinConfirmar }: { onEntro: AlEntrar; onSinConfirmar: (correo: string) => void }) {
  const { entrar, entrando } = useEntrar();
  const form = useZodForm(loginSchema, { correo: '', contrasena: '' });
  const [falla, setFalla] = useState<CampoLogin | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const campoCorreo = useRef<HTMLInputElement>(null);
  const campoClave = useRef<HTMLInputElement>(null);

  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    const datos = form.enviar();
    if (!datos || entrando) return;
    setFalla(null);
    setAviso(null);
    const r = await entrar(datos.correo, datos.contrasena);
    if (r.ok) return onEntro({ correo: datos.correo.trim().toLowerCase(), nombre: r.nombre }, r.destino);
    if (r.sinConfirmar) return onSinConfirmar(datos.correo);
    setFalla(r.campo);
    if (!r.campo) return setAviso(r.mensaje);
    (r.campo === 'cuenta' ? campoCorreo : campoClave).current?.focus();
  };
  const cambiar = (campo: 'correo' | 'contrasena', valor: string) => { form.cambiar(campo, valor); setFalla(null); };

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate className="flex flex-col gap-4">
      <Input ref={campoCorreo} label="Correo electrónico" type="email" inputMode="email" autoComplete="email"
        icon={<Mail size={17} />} placeholder="nombre@correo.com" value={form.valores.correo}
        error={form.errores.correo ?? (falla === 'cuenta' ? NO_CUENTA : undefined)}
        onChange={(e) => cambiar('correo', e.target.value)} onBlur={() => form.valores.correo && form.salir('correo')} />
      <PasswordInput ref={campoClave} label="Contraseña" autoComplete="current-password" value={form.valores.contrasena}
        error={form.errores.contrasena ?? (falla === 'clave' ? NO_CLAVE : undefined)}
        onChange={(e) => cambiar('contrasena', e.target.value)} />
      <Link href={RUTA_RECUPERAR} className="-my-2 inline-flex min-h-11 items-center self-end text-sm font-semibold text-primary dark:text-dark">
        ¿Olvidó su contraseña?
      </Link>
      <FormAlert message={aviso} />
      <BotonAcceso enviando={entrando}>{entrando ? 'Iniciando sesión…' : 'Iniciar sesión'}</BotonAcceso>
    </form>
  );
}
