/**
 * LoginPersonalForm.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Inicio de sesión del personal de tienda: teléfono y PIN
 *            de 6 dígitos (sin correo). Al entrar va directo a /vender.
 *
 * POR QUÉ EXISTE: Al cajero el Dueño lo crea desde Miembros con su
 *            teléfono y un PIN (37_personal_pin.sql). La cuenta usa un
 *            correo interno que arma lib/personal.ts; la persona nunca lo ve.
 *            El intento va directo a Supabase Auth, que limita los
 *            intentos por IP (frena a quien quiera adivinar el PIN).
 *
 * DEPENDE DE: hooks/useAuth.ts, lib/personal.ts, services/authErrors.ts
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState, type FormEvent } from 'react';
import { Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { DIGITOS_PIN } from '@/lib/constants';
import { correoDePersonal, normalizarTelefono, pinValido } from '@/lib/personal';
import { RUTA_VENDER, navegarConRecarga } from '@/lib/routes';
import { MENSAJE_SIN_CONEXION } from '@/services/authErrors';
import { AuthHeading, FormAlert } from './AuthHeading';
import { PasswordInput } from './PasswordInput';

const DATOS_MAL = 'Teléfono o PIN incorrectos. Si se te olvidó el PIN, pedile uno nuevo al Dueño.';

export function LoginPersonalForm({ onUsarCorreo }: { onUsarCorreo: () => void }) {
  const { iniciarSesion } = useAuth();
  const [telefono, setTelefono] = useState('');
  const [pin, setPin] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    const tel = normalizarTelefono(telefono);
    if (!tel) return setAviso('El teléfono lleva 8 dígitos, por ejemplo 5555 1234.');
    if (!pinValido(pin)) return setAviso(`El PIN lleva ${DIGITOS_PIN} números.`);
    setIsSending(true);
    const resultado = await iniciarSesion({ correo: correoDePersonal(tel), contrasena: pin });
    setIsSending(false);
    if (!resultado.ok) return setAviso(resultado.error === MENSAJE_SIN_CONEXION ? resultado.error : DATOS_MAL);
    navegarConRecarga(RUTA_VENDER);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <AuthHeading title="Entrá a la tienda" subtitle="Con el teléfono y el PIN que te dio el Dueño." />
      <Input label="Teléfono" type="tel" inputMode="tel" autoComplete="tel-national"
        icon={<Smartphone size={17} />} placeholder="5555 1234" value={telefono}
        onChange={(e) => setTelefono(e.target.value)} />
      <PasswordInput label={`PIN (${DIGITOS_PIN} números)`} autoComplete="current-password" inputMode="numeric"
        maxLength={DIGITOS_PIN} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
      <FormAlert message={aviso} />
      <Button type="submit" size="lg" fullWidth disabled={isSending}>
        {isSending ? 'Entrando…' : 'Entrar'}
      </Button>
      <button type="button" onClick={onUsarCorreo}
        className="min-h-11 text-center text-sm font-black text-primary">
        Entrar con correo
      </button>
    </form>
  );
}
