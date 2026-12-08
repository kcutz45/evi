/**
 * HojaPago.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para pagarle a un proveedor una compra al crédito:
 *            cuánto (todo lo que se debe o un abono) y con qué.
 *
 * POR QUÉ EXISTE: La compra al crédito se paga después; a veces en
 *            partes. Ya trae lleno el saldo y el Cajón. Solo pinta;
 *            guardar lo hace hooks/useFacturas.ts.
 *
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { faltaEnPago, pagoInicial, cambiarCuenta } from '@/lib/pagos';
import type { CuentaDinero, DatosPago, Factura } from '@/types/facturas';
import { CamposPago } from './CamposPago';

interface HojaPagoProps {
  factura: Factura;
  cuentas: CuentaDinero[];
  enviando: boolean;
  onPagar: (monto: number, pago: DatosPago) => Promise<boolean>;
  onCerrar: () => void;
}

export function HojaPago({ factura, cuentas, enviando, onPagar, onCerrar }: HojaPagoProps) {
  const saldo = Math.round((factura.total - factura.pagado) * 100) / 100;
  const [monto, setMonto] = useState(saldo.toFixed(2));
  const [pago, setPago] = useState<DatosPago>(() => pagoInicial(cuentas));
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar = (c: Partial<DatosPago>) => setPago((p) => (c.cuentaId ? cambiarCuenta(p, cuentas, c.cuentaId) : { ...p, ...c }));
  const pagar = async () => {
    const valor = leerMonto(monto);
    const error = faltaEnPago(pago, valor, saldo);
    setFalta(error);
    if (!error && valor && (await onPagar(valor, pago))) onCerrar();
  };
  return (
    <Hoja titulo={`Pagar a ${factura.proveedor}`} subtitulo={`${factura.numero} · se debe ${formatCurrency(saldo)}`} onCerrar={onCerrar} onEnviar={() => void pagar()}>
      <Input label="Cuánto pagás" inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)}
        hint="Si es solo un abono, escribí cuánto. Lo demás queda por pagar." autoFocus />
      <CamposPago cuentas={cuentas} pago={pago} onCambiar={cambiar} />
      {falta && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{falta}</p>}
      <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : `Pagar ${formatCurrency(leerMonto(monto) ?? 0)}`}</Button>
    </Hoja>
  );
}
