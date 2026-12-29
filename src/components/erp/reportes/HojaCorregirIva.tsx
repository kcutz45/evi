/**
 * HojaCorregirIva.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para corregir el IVA de una factura que se guardó sin
 *            él: muestra antes y después, cuánto crédito fiscal suma y
 *            pide el motivo.
 *
 * POR QUÉ EXISTE: El total no cambia, pero el crédito de IVA sí; por eso
 *            queda el motivo en la auditoría. Solo pinta: el envío lo
 *            hace el hook.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, components/ui/Input.tsx,
 *             lib/reporteContador.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { formatCurrency } from '@/lib/formatCurrency';
import { ivaSeparado, type CompraReporte } from '@/lib/reporteContador';

const MOTIVO_MIN = 5;
const MOTIVO_MAX = 200;

interface HojaCorregirIvaProps {
  compra: CompraReporte;
  corrigiendo: boolean;
  error: string | null;
  onCorregir: (facturaId: string, motivo: string) => Promise<boolean>;
  onCerrar: () => void;
}

function Columna({ titulo, base, iva }: { titulo: string; base: number; iva: number }) {
  return (
    <div className="flex flex-1 flex-col gap-0.5 rounded-tile bg-light p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <p className="text-sm font-normal tabular-nums">Base {formatCurrency(base)}</p>
      <p className="text-sm font-semibold tabular-nums">IVA {formatCurrency(iva)}</p>
    </div>
  );
}

export function HojaCorregirIva({ compra, corrigiendo, error, onCorregir, onCerrar }: HojaCorregirIvaProps) {
  const [motivo, setMotivo] = useState('');
  const [intento, setIntento] = useState(false);
  const despues = ivaSeparado(compra);
  const corto = motivo.trim().length < MOTIVO_MIN;
  const enviar = () => {
    setIntento(true);
    if (corto) return;
    void onCorregir(compra.id, motivo.trim()).then((ok) => ok && onCerrar());
  };
  const nombre = [compra.serie, compra.numero].filter(Boolean).join(' ') || 'Factura';
  return (
    <Hoja titulo="Corregir IVA de la factura" subtitulo={`${nombre} · ${compra.proveedor}`} onCerrar={onCerrar} onEnviar={enviar}>
      <div className="flex gap-2">
        <Columna titulo="Antes" base={compra.base} iva={compra.iva} />
        <Columna titulo="Después" base={despues.base} iva={despues.iva} />
      </div>
      <p className="text-sm font-normal text-muted">El total no cambia: {formatCurrency(compra.total)}.</p>
      <p className="text-sm font-semibold">Se suma {formatCurrency(despues.iva)} a su crédito fiscal de este mes.</p>
      <Input label="Motivo de la corrección" placeholder="La factura traía IVA y se registró sin él" maxLength={MOTIVO_MAX}
        value={motivo} onChange={(e) => setMotivo(e.target.value)}
        error={intento && corto ? `Contanos el motivo (mínimo ${MOTIVO_MIN} letras).` : undefined} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft p-3 text-sm font-medium text-gold-ink ring-1 ring-gold">{error}</p>}
      <button type="submit" disabled={corrigiendo}
        className="inline-flex h-12 items-center justify-center rounded-tile bg-fuerte px-4 font-semibold text-fuerte-ink hover:bg-fuerte-soft disabled:opacity-40">
        {corrigiendo ? 'Corrigiendo…' : 'Corregir IVA'}
      </button>
    </Hoja>
  );
}
