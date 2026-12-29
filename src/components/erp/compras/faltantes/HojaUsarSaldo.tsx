/**
 * HojaUsarSaldo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para usar el saldo a favor en una compra al crédito del mismo proveedor.
 *
 * POR QUÉ EXISTE: El saldo baja la deuda sin mover dinero (apply_supplier_credit, 61).
 *
 * DEPENDE DE: components/ui (Hoja, CampoSelect, Input), services/erp/faltantesService.ts
 * USADO EN:   components/erp/compras/faltantes/FaltantesProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useEnvio } from '@/hooks/useEnvio';
import { escribirMonto, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { etiquetaDocumento } from '@/lib/porPagarTextos';
import { usarSaldo } from '@/services/erp/faltantesService';
import type { DocumentoPorPagar } from '@/types/porPagar';

interface HojaUsarSaldoProps {
  companyId: string;
  proveedor: string;
  saldo: number;
  pendientes: DocumentoPorPagar[];
  onUsado: () => void;
  onCerrar: () => void;
}

const sugerido = (saldo: number, d: DocumentoPorPagar | undefined) => Math.min(saldo, d?.pendiente ?? 0).toFixed(2);

export function HojaUsarSaldo({ companyId, proveedor, saldo, pendientes, onUsado, onCerrar }: HojaUsarSaldoProps) {
  const [compraId, setCompraId] = useState(pendientes[0]?.id ?? '');
  const compra = pendientes.find((d) => d.id === compraId);
  const [monto, setMonto] = useState(() => sugerido(saldo, compra));
  const envio = useEnvio();
  const valor = leerMonto(monto) ?? 0;
  const maximo = Math.min(saldo, compra?.pendiente ?? 0);
  const falta = valor <= 0 ? 'Ingrese el monto.' : valor > maximo ? `Puede usar hasta ${formatCurrency(maximo)}.` : null;
  const elegir = (id: string) => { setCompraId(id); setMonto(sugerido(saldo, pendientes.find((d) => d.id === id))); };
  const enviar = async () => {
    if (falta || envio.enviando) return;
    if (await envio.enviar((clave) => usarSaldo(companyId, clave, compraId, valor))) { onUsado(); onCerrar(); }
  };
  return (
    <Hoja titulo="Usar saldo a favor" subtitulo={`${proveedor} · Disponible ${formatCurrency(saldo)}`} onCerrar={envio.enviando ? () => undefined : onCerrar} onEnviar={() => void enviar()}>
      <CampoSelect label="¿En qué compra?" value={compraId} onChange={elegir}
        opciones={pendientes.map((d) => ({ valor: d.id, texto: `${etiquetaDocumento(d)} · debe ${formatCurrency(d.pendiente)}` }))} />
      <Input label="Monto" inputMode="decimal" value={monto} error={falta ?? undefined} onChange={(e) => setMonto(escribirMonto(e.target.value, monto))} />
      {!falta && compra && <p className="rounded-tile bg-light px-3.5 py-2.5 text-sm text-dark">Le quedará debiendo {formatCurrency(compra.pendiente - valor)} de esta compra.</p>}
      {envio.error && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{envio.error}</p>}
      <Button type="submit" disabled={envio.enviando || Boolean(falta)}>{envio.enviando ? 'Guardando…' : 'Usar saldo'}</Button>
    </Hoja>
  );
}
