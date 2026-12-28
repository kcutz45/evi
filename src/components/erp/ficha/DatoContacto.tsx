/**
 * DatoContacto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un dato de la ficha (teléfono, NIT…) con lo que se puede hacer con él:
 *            llamar, copiar o escribir por WhatsApp.
 *
 * POR QUÉ EXISTE: El teléfono y el NIT se usan fuera de EVI: copiarlos a mano trae errores.
 *
 * DEPENDE DE: lib/mensajePedido.ts (enlaceWhatsApp)
 * USADO EN:   ficha/CabeceraFicha.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Copy, MessageCircle, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { enlaceWhatsApp } from '@/lib/mensajePedido';

export const SIN_DATO = 'Sin registrar';

export interface DatoFicha {
  Icon: LucideIcon;
  texto: string;
  valor: string;
  href?: string;
  // Lo que se lee en teléfono con los datos plegados.
  corto?: string;
  copiar?: boolean;
  whatsapp?: boolean;
}

const ACCION = 'grid size-11 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:size-8';
const MS_AVISO = 1600;

function BotonCopiar({ texto, valor }: { texto: string; valor: string }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), MS_AVISO);
    } catch { /* sin portapapeles */ }
  };
  return (
    <button type="button" className={ACCION} title="Copiar" aria-label={copiado ? 'Copiado' : `Copiar ${texto.toLowerCase()}`} onClick={() => void copiar()}>
      {copiado ? <Check size={15} className="text-mint-dark" aria-hidden /> : <Copy size={15} aria-hidden />}
    </button>
  );
}

export function DatoContacto({ d }: { d: DatoFicha }) {
  const hay = d.valor !== SIN_DATO;
  return (
    <div className="flex min-w-0 items-center gap-2.5 lg:px-4 lg:first:pl-0 lg:last:pr-0">
      <d.Icon size={17} strokeWidth={1.75} className="flex-none text-muted" aria-hidden />
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-muted">{d.texto}</dt>
        <dd className={cn('break-words text-sm font-medium', hay ? 'text-dark' : 'text-muted')}>
          {d.href ? <a href={d.href} className="underline-offset-2 hover:underline">{d.valor}</a> : d.valor}
        </dd>
      </div>
      {hay && (d.copiar || d.whatsapp) && (
        <span className="flex flex-none">
          {d.copiar && <BotonCopiar texto={d.texto} valor={d.valor} />}
          {d.whatsapp && <a href={enlaceWhatsApp(d.valor, '')} target="_blank" rel="noreferrer" className={ACCION} title="WhatsApp" aria-label="Escribir por WhatsApp"><MessageCircle size={15} aria-hidden /></a>}
        </span>
      )}
    </div>
  );
}
