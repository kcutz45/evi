/**
 * EntrarConPin.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Entrar en un dispositivo conocido: muestra el
 *            nombre y solo pide el PIN.
 *
 * POR QUÉ EXISTE: Decidido con el dueño (24-dic-2026): el teléfono se
 *            escribe una vez por dispositivo; el PIN, siempre (si alguien
 *            más agarra el aparato, sin el PIN no entra).
 *
 * DEPENDE DE: hooks/useEntrar.ts, CasillasPin, MarcoCuenta
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { useEntrar } from '@/hooks/useEntrar';
import { correoDe } from '@/lib/cuentasDispositivo';
import { FormAlert } from './AuthHeading';
import { CasillasPin } from './CasillasPin';
import { MarcoCuenta, type EntrarConocidaProps } from './MarcoCuenta';

export function EntrarConPin({ cuenta, onEntro, onOtra, onOlvidar }: EntrarConocidaProps) {
  const { entrar, entrando } = useEntrar();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [aviso, setAviso] = useState<string | null>(null);

  const probar = async (completo: string) => {
    setAviso(null);
    const r = await entrar(correoDe(cuenta), completo);
    if (r.ok) return onEntro({ ...cuenta, nombre: r.nombre || cuenta.nombre }, r.destino);
    setPin('');
    if (r.campo === 'clave') setError('PIN incorrecto. Intente nuevamente.');
    else setAviso(r.campo === 'cuenta' ? 'Este teléfono ya no está registrado. Utilice otra cuenta.' : r.mensaje.replace('Correo o contraseña', 'Teléfono o PIN'));
  };
  return (
    <MarcoCuenta cuenta={cuenta} procesando={entrando} subtitulo="Ingrese su PIN para continuar." onOtra={onOtra} onOlvidar={onOlvidar}>
      <CasillasPin autoFocus valor={pin} error={error} procesando={entrando}
        onCambiar={(p) => { setPin(p); if (p) setError(undefined); }} onCompleto={(p) => void probar(p)} />
      <p role="status" className="min-h-5 text-center text-sm text-muted">{entrando && 'Iniciando sesión…'}</p>
      <FormAlert message={aviso} />
      <p className="text-center text-xs text-muted">¿Olvidó su PIN? Solicite uno nuevo al administrador de su empresa.</p>
    </MarcoCuenta>
  );
}
