/**
 * login/page.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ruta pública /login. Monta la pantalla de entrar
 *            (correo, o teléfono y PIN para el personal).
 *
 * NOTA:      Si ya hay sesión, el middleware redirige a /inicio antes
 *            de que esta página se pinte.
 * ---------------------------------------------------------------
 */
import type { Metadata } from 'next';
import { LoginPantalla } from '@/components/auth/LoginPantalla';

export const metadata: Metadata = { title: 'Iniciar sesión — EVI' };

export default function LoginPage() {
  return <LoginPantalla />;
}
