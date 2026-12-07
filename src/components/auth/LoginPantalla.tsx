/**
 * LoginPantalla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La pantalla /login con sus dos formas de entrar: con
 *            correo (dueños y quien se registró) o con teléfono y PIN
 *            (personal de tienda).
 *
 * POR QUÉ EXISTE: La página es de servidor; el cambio de forma necesita
 *            estado del navegador y vive aquí.
 *
 * DEPENDE DE: components/auth/LoginForm.tsx, LoginPersonalForm.tsx
 * USADO EN:   app/(auth)/login/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { LoginForm } from './LoginForm';
import { LoginPersonalForm } from './LoginPersonalForm';

export function LoginPantalla() {
  const [conPin, setConPin] = useState(false);
  if (conPin) return <LoginPersonalForm onUsarCorreo={() => setConPin(false)} />;
  return (
    <div className="flex flex-col gap-3">
      <LoginForm />
      <button type="button" onClick={() => setConPin(true)}
        className="min-h-11 text-center text-sm font-black text-primary">
        Soy personal de tienda: entrar con teléfono y PIN
      </button>
    </div>
  );
}
