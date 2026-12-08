/**
 * CampoPin.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El PIN de 6 números que el Dueño le da al personal, a la
 *            vista (se lo tiene que pasar), con «Otro» para generar uno
 *            al azar.
 *
 * POR QUÉ EXISTE: Lo usan crear personal y cambiar el PIN. Generarlo al
 *            azar evita los PIN fáciles (123456, 111111).
 *
 * DEPENDE DE: components/ui (Input, Button), lib/personal.ts
 * USADO EN:   components/erp/miembros/CamposPersonal.tsx, HojaCambiarPin.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { KeyRound, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DIGITOS_PIN } from '@/lib/constants';
import { generarPin } from '@/lib/personal';

export function CampoPin({ valor, onCambiar }: { valor: string; onCambiar: (pin: string) => void }) {
  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1">
        <Input label={`PIN (${DIGITOS_PIN} números)`} inputMode="numeric" autoComplete="off" maxLength={DIGITOS_PIN}
          value={valor} onChange={(e) => onCambiar(e.target.value.replace(/\D/g, ''))}
          icon={<KeyRound size={16} aria-hidden />} className="font-mono tracking-widest" />
      </div>
      <Button type="button" variant="soft" icon={<RefreshCw size={16} aria-hidden />} onClick={() => onCambiar(generarPin())}>
        Otro
      </Button>
    </div>
  );
}
