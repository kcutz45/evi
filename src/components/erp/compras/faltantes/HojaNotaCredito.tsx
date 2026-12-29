/**
 * HojaNotaCredito.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar la nota de crédito que entregó el proveedor, o anotar que no la entregará.
 *
 * POR QUÉ EXISTE: La nota suele llegar días después de resolver el faltante.
 *
 * DEPENDE DE: services/erp/notaCreditoService.ts, lib/notasCredito.ts
 * USADO EN:   components/erp/compras/faltantes/FaltantesProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useEnvio } from '@/hooks/useEnvio';
import { hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoPlazo } from '@/lib/notasCredito';
import { guardarNota } from '@/services/erp/notaCreditoService';
import type { NotaPendiente } from '@/types/faltantes';

export function HojaNotaCredito({ companyId, nota, onGuardada, onCerrar }: { companyId: string; nota: NotaPendiente; onGuardada: () => void; onCerrar: () => void }) {
  const [serie, setSerie] = useState('');
  const [numero, setNumero] = useState('');
  const envio = useEnvio();
  const guardar = async (dada: boolean) => {
    if (envio.enviando || (dada && !numero.trim())) return;
    if (await envio.enviar(() => guardarNota(companyId, nota.id, dada ? { serie, numero } : null))) { onGuardada(); onCerrar(); }
  };
  const detalle = [nota.factura && `Factura ${nota.factura}`, formatCurrency(nota.monto), textoPlazo(nota, hoyGT())].filter(Boolean).join(' · ');
  return (
    <Hoja titulo="Nota de crédito" subtitulo={nota.proveedor} onCerrar={envio.enviando ? () => undefined : onCerrar} onEnviar={() => void guardar(true)}>
      <p className="tabular text-sm text-muted">{detalle}</p>
      <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
        <Input label="Serie" value={serie} maxLength={40} autoComplete="off" onChange={(e) => setSerie(e.target.value.toUpperCase())} />
        <Input label="Número" value={numero} maxLength={60} autoComplete="off" onChange={(e) => setNumero(e.target.value)} />
      </div>
      {envio.error && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{envio.error}</p>}
      <Button type="submit" disabled={!numero.trim() || envio.enviando}>{envio.enviando ? 'Guardando…' : 'Registrar nota'}</Button>
      {!nota.noLaDara && (
        <button type="button" disabled={envio.enviando} onClick={() => void guardar(false)}
          className="min-h-11 self-center rounded-tile px-3 text-sm font-medium text-muted hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60">El proveedor no la entregará</button>
      )}
    </Hoja>
  );
}
