/**
 * HojaCambiarPin.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Darle un PIN nuevo al personal que olvidó el suyo. Al
 *            guardar, muestra el PIN una vez para pasárselo.
 *
 * POR QUÉ EXISTE: El personal no tiene correo para recuperar la
 *            contraseña: el Dueño le da otro PIN (ruta /api/erp/personal,
 *            solo a personal creado por esta empresa).
 *
 * DEPENDE DE: components/ui (Hoja, Button), CampoPin, lib/personal.ts
 * USADO EN:   components/erp/miembros/PantallaMiembros.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { generarPin, pinFacil, pinValido } from '@/lib/personal';
import { CampoPin } from './CampoPin';

interface HojaCambiarPinProps {
  nombre: string;
  enviando: boolean;
  onGuardar: (pin: string) => Promise<string | null>;
  onCerrar: () => void;
}

export function HojaCambiarPin({ nombre, enviando, onGuardar, onCerrar }: HojaCambiarPinProps) {
  const [pin, setPin] = useState(generarPin);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const guardar = async () => {
    if (enviando) return;
    if (!pinValido(pin) || pinFacil(pin)) return setError('Usá 6 números que no sean fáciles (tocá «Otro»).');
    const e = await onGuardar(pin);
    if (e) setError(e); else setListo(true);
  };
  if (listo) {
    return (
      <Hoja titulo="PIN cambiado" subtitulo={`Pasale a ${nombre} su PIN nuevo. No se vuelve a mostrar.`} onCerrar={onCerrar}>
        <p className="rounded-card bg-mint-soft p-4 text-center font-mono text-2xl font-bold tracking-widest text-mint-ink dark:text-mint-dark">{pin}</p>
        <div className="flex justify-end"><Button type="button" variant="primary" onClick={onCerrar}>Entendido</Button></div>
      </Hoja>
    );
  }
  return (
    <Hoja titulo={`PIN nuevo para ${nombre}`} subtitulo="El PIN de antes deja de servir para entrar. Si la persona se fue, mejor quitale el rol: así deja de entrar al instante." onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <CampoPin valor={pin} onCambiar={setPin} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={enviando}>{enviando ? 'Guardando…' : 'Cambiar PIN'}</Button>
      </div>
    </Hoja>
  );
}
