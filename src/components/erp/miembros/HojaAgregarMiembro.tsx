/**
 * HojaAgregarMiembro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar a alguien al equipo: su correo y qué va a hacer
 *            (cajero, vendedor, bodeguero…).
 *
 * POR QUÉ EXISTE: La persona crea su cuenta en /registro con su propia
 *            contraseña; el Dueño solo escribe el correo y elige el rol.
 *            Así nadie anota contraseñas ajenas.
 *
 * DEPENDE DE: components/ui (Hoja, Input, Button), types/miembros.ts
 * USADO EN:   components/erp/miembros/PantallaMiembros.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Mail } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { RUTA_REGISTRO } from '@/lib/routes';
import type { RolDisponible } from '@/types/miembros';

interface HojaAgregarMiembroProps {
  roles: RolDisponible[];
  enviando: boolean;
  onAgregar: (correo: string, rol: string) => Promise<string | null>;
  onCerrar: () => void;
}

export function HojaAgregarMiembro({ roles, enviando, onAgregar, onCerrar }: HojaAgregarMiembroProps) {
  const [correo, setCorreo] = useState('');
  const [rol, setRol] = useState('');
  const [error, setError] = useState<string | null>(null);
  const enviar = async () => {
    const e = await onAgregar(correo, rol);
    if (e) setError(e); else onCerrar();
  };
  return (
    <Hoja titulo="Agregar al equipo" onCerrar={onCerrar} onEnviar={() => void enviar()}
      subtitulo={`Primero la persona crea su cuenta en EVI (${RUTA_REGISTRO}) con su correo y su contraseña. Después la agregás aquí.`}>
      <Input label="Correo de su cuenta" type="email" inputMode="email" autoComplete="off" autoFocus value={correo}
        onChange={(e) => setCorreo(e.target.value)} placeholder="ana@gmail.com" icon={<Mail size={16} aria-hidden />} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-muted">¿Qué va a hacer?</legend>
        {roles.map((r) => (
          <label key={r.codigo} className={cn('flex min-h-11 cursor-pointer items-start gap-3 rounded-tile px-3 py-2.5 ring-1',
            rol === r.codigo ? 'bg-primary-soft ring-primary' : 'bg-surface ring-line hover:bg-light')}>
            <input type="radio" name="rol" value={r.codigo} checked={rol === r.codigo} onChange={() => setRol(r.codigo)} className="mt-1 accent-primary" />
            <span className="flex flex-col">
              <span className="font-semibold text-dark">{r.nombre}</span>
              {r.descripcion && <span className="text-xs text-muted">{r.descripcion}</span>}
            </span>
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={enviando}>{enviando ? 'Agregando…' : 'Agregar'}</Button>
      </div>
    </Hoja>
  );
}
