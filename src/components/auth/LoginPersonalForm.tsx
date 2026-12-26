/**
 * LoginPersonalForm.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primera vez en un dispositivo: teléfono y PIN de 6 dígitos
 *            (gerentes y personal, sin correo). Marca el campo que falló.
 *
 * POR QUÉ EXISTE: La cuenta la crea el Dueño (Gerentes) o el Gerente
 *            (Miembros) con teléfono y PIN. Usa un correo interno que
 *            arma lib/personal.ts; la persona nunca lo ve. El intento va
 *            directo a Supabase Auth, que limita los intentos por IP.
 *
 * DEPENDE DE: hooks/useEntrar.ts, lib/personal.ts, CasillasPin
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Smartphone } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useEntrar, type ResultadoEntrar } from '@/hooks/useEntrar';
import { DIGITOS_PIN } from '@/lib/constants';
import { correoDePersonal, normalizarTelefono, pinValido } from '@/lib/personal';
import { FormAlert } from './AuthHeading';
import { BotonAcceso } from './BotonAcceso';
import { CasillasPin } from './CasillasPin';
import type { AlEntrar } from './MarcoCuenta';

interface Fallas { telefono?: string; pin?: string; general?: string }

function revisar(tel: string | null, pin: string): Fallas {
  if (!tel) return { telefono: 'Ingrese un número de 8 dígitos. Ejemplo: 5555 1234.' };
  return pinValido(pin) ? {} : { pin: `Ingrese los ${DIGITOS_PIN} dígitos de su PIN.` };
}

function aFallas(r: Extract<ResultadoEntrar, { ok: false }>): Fallas {
  if (r.campo === 'cuenta') return { telefono: 'Este número no está registrado. Verifique e intente nuevamente.' };
  if (r.campo === 'clave') return { pin: 'PIN incorrecto. Intente nuevamente.' };
  return { general: r.mensaje.replace('Correo o contraseña', 'Teléfono o PIN') };
}

export function LoginPersonalForm({ onEntro }: { onEntro: AlEntrar }) {
  const { entrar, entrando } = useEntrar();
  const [telefono, setTelefono] = useState('');
  const [pin, setPin] = useState('');
  const [fallas, setFallas] = useState<Fallas>({});
  const campoTel = useRef<HTMLInputElement>(null);
  const campoPin = useRef<HTMLInputElement>(null);

  // Muestra el error en su campo y deja el cursor ahí.
  const marcar = (f: Fallas) => {
    setFallas(f);
    (f.telefono ? campoTel : campoPin).current?.focus();
  };
  // Al completar el PIN entra solo; el botón queda para reintentar tras corregir el teléfono.
  const intentar = async (clave: string) => {
    if (entrando) return;
    const tel = normalizarTelefono(telefono);
    const antes = revisar(tel, clave);
    if (!tel || antes.telefono || antes.pin) return marcar(antes);
    const r = await entrar(correoDePersonal(tel), clave);
    if (r.ok) return onEntro({ telefono: tel, nombre: r.nombre }, r.destino);
    if (r.campo === 'clave') setPin('');
    marcar(aFallas(r));
  };
  const enviar = (event: FormEvent) => { event.preventDefault(); void intentar(pin); };

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <Input ref={campoTel} label="Teléfono" type="tel" inputMode="tel" autoComplete="tel-national" autoFocus
        icon={<Smartphone size={17} />} placeholder="5555 1234" value={telefono} error={fallas.telefono}
        onChange={(e) => { setTelefono(e.target.value); setFallas({}); }} />
      <CasillasPin ref={campoPin} valor={pin} error={fallas.pin} procesando={entrando}
        onCambiar={(p) => { setPin(p); if (p) setFallas({}); }} onCompleto={(p) => void intentar(p)} />
      <FormAlert message={fallas.general ?? null} />
      <BotonAcceso enviando={entrando}>{entrando ? 'Iniciando sesión…' : 'Iniciar sesión'}</BotonAcceso>
      <p className="text-balance text-center text-xs text-muted">En su próximo ingreso desde este dispositivo solo se solicitará el PIN.</p>
    </form>
  );
}
