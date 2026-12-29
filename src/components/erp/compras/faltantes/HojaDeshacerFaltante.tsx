/**
 * HojaDeshacerFaltante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para deshacer un faltante resuelto: dice qué vuelve a quedar y pide el motivo.
 *
 * POR QUÉ EXISTE: Un error al registrarlo no puede quedarse para siempre (void_purchase_shortage, 61).
 *
 * DEPENDE DE: components/ui (Hoja, Input), services/erp/faltantesService.ts
 * USADO EN:   components/erp/compras/faltantes/FaltantesProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useEnvio } from '@/hooks/useEnvio';
import { MOTIVO_MAXIMO, MOTIVO_MINIMO } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import { deshacerFaltante } from '@/services/erp/faltantesService';
import type { FaltanteResuelto } from '@/types/faltantes';

function queVuelve(r: FaltanteResuelto): string {
  const monto = formatCurrency(r.monto);
  if (r.como === 'dinero') return `Salen ${monto} de ${r.cuenta ?? 'la cuenta'}`;
  if (r.como === 'perdida') return `Se quita la pérdida de ${monto}`;
  return `Se quita el descuento de ${monto}`;
}

export function HojaDeshacerFaltante({ companyId, resuelto, onDeshecho, onCerrar }: {
  companyId: string; resuelto: FaltanteResuelto; onDeshecho: () => void; onCerrar: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const envio = useEnvio();
  const corto = motivo.trim().length < MOTIVO_MINIMO;
  const enviar = async () => {
    if (corto || envio.enviando) return;
    if (await envio.enviar(() => deshacerFaltante(companyId, resuelto.id, motivo.trim()))) { onDeshecho(); onCerrar(); }
  };
  return (
    <Hoja titulo="Deshacer" subtitulo={resuelto.pedido} onCerrar={envio.enviando ? () => undefined : onCerrar} onEnviar={() => void enviar()}>
      <p className="rounded-tile bg-light px-3.5 py-2.5 text-sm text-dark">{queVuelve(resuelto)} y los productos regresan a Por recibir.</p>
      <Input label="Motivo" value={motivo} maxLength={MOTIVO_MAXIMO} placeholder="Ej. El proveedor confirmó la entrega" hint={`Mínimo ${MOTIVO_MINIMO} letras.`} onChange={(e) => setMotivo(e.target.value)} />
      {envio.error && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{envio.error}</p>}
      <Button type="submit" disabled={corto || envio.enviando}>{envio.enviando ? 'Guardando…' : 'Deshacer'}</Button>
    </Hoja>
  );
}
