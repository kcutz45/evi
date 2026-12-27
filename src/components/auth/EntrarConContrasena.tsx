/**
 * EntrarConContrasena.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Entrar en un dispositivo conocido con una cuenta de correo:
 *            solo pide la contraseña.
 *
 * POR QUÉ EXISTE: Las cuentas de correo no se recordaban y al salir solo
 *            aparecían las de teléfono (reporte del dueño, 26-dic-2026).
 *
 * DEPENDE DE: hooks/useEntrar.ts, MarcoCuenta, PasswordInput
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useEntrar } from '@/hooks/useEntrar';
import { correoDe } from '@/lib/cuentasDispositivo';
import { RUTA_RECUPERAR } from '@/lib/routes';
import { FormAlert } from './AuthHeading';
import { BotonAcceso } from './BotonAcceso';
import { MarcoCuenta, type EntrarConocidaProps } from './MarcoCuenta';
import { PasswordInput } from './PasswordInput';

export function EntrarConContrasena({ cuenta, onEntro, onOtra, onOlvidar }: EntrarConocidaProps) {
  const { entrar, entrando } = useEntrar();
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [aviso, setAviso] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  // También en el celular: acaba de tocar su cuenta y lo único que falta es la contraseña.
  useEffect(() => campo.current?.focus(), []);

  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    if (entrando) return;
    if (!clave) { setError('Ingrese su contraseña.'); return campo.current?.focus(); }
    setAviso(null);
    const r = await entrar(correoDe(cuenta), clave);
    if (r.ok) return onEntro({ ...cuenta, nombre: r.nombre || cuenta.nombre }, r.destino);
    if (r.campo === 'clave') setError('Contraseña incorrecta. Intente nuevamente.');
    else setAviso(r.campo === 'cuenta' ? 'Este correo ya no está registrado. Utilice otra cuenta.' : r.mensaje);
    campo.current?.focus();
  };
  return (
    <MarcoCuenta cuenta={cuenta} procesando={entrando} subtitulo={cuenta.nombre ? correoDe(cuenta) : 'Ingrese su contraseña para continuar.'} onOtra={onOtra} onOlvidar={onOlvidar}>
      <form onSubmit={(e) => void enviar(e)} noValidate className="flex flex-col gap-4">
        {/* Oculto: así el gestor de contraseñas sabe de qué cuenta es la clave. */}
        <input type="email" autoComplete="username" value={correoDe(cuenta)} readOnly tabIndex={-1} aria-hidden className="sr-only" />
        <PasswordInput ref={campo} label="Contraseña" autoComplete="current-password" value={clave} error={error}
          onChange={(e) => { setClave(e.target.value); setError(undefined); }} />
        <Link href={RUTA_RECUPERAR} className="-my-2 inline-flex min-h-11 items-center self-end text-sm font-semibold text-primary dark:text-dark">¿Olvidó su contraseña?</Link>
        <FormAlert message={aviso} />
        <BotonAcceso enviando={entrando}>{entrando ? 'Iniciando sesión…' : 'Iniciar sesión'}</BotonAcceso>
      </form>
    </MarcoCuenta>
  );
}
