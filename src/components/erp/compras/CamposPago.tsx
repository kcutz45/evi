/**
 * CamposPago.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Con qué se paga al proveedor: de qué cuenta sale (Cajón o
 *            banco), el método que permite esa cuenta y la referencia de
 *            la boleta o el cheque (obligatoria si sale de un banco:
 *            pay_supplier la pide).
 *
 * POR QUÉ EXISTE: Lo usan la compra de contado y el pago posterior desde
 *            Facturas. Si solo está el Cajón, se ve solo «Efectivo, del
 *            Cajón»: nada que elegir.
 *
 * USADO EN:   components/erp/compras/compra/RegistrarCompra.tsx,
 *             components/erp/compras/HojaPago.tsx, porPagar/PasosPagoProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, Landmark } from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/Input';
import { metodosDe, TEXTO_METODO } from '@/lib/pagos';
import { RUTA_CUENTAS_DINERO } from '@/lib/routes';
import type { CuentaDinero, DatosPago } from '@/types/facturas';
import { Segmentado } from '../Segmentado';

interface CamposPagoProps {
  cuentas: CuentaDinero[];
  pago: DatosPago;
  onCambiar: (c: Partial<DatosPago>) => void;
}

export function CamposPago({ cuentas, pago, onCambiar }: CamposPagoProps) {
  const cuenta = cuentas.find((c) => c.id === pago.cuentaId);
  const metodos = metodosDe(cuenta);
  if (cuentas.length === 0) {
    return <p className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">No hay de dónde pagar: falta la cuenta del Cajón. Solicite al Dueño que la revise.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {cuentas.length > 1 ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">Cuenta de origen (efectivo o banco)</span>
          <Segmentado etiqueta="De dónde sale el dinero" valor={pago.cuentaId} onCambiar={(cuentaId) => onCambiar({ cuentaId })}
            opciones={cuentas.map((c) => ({ valor: c.id, texto: c.nombre }))} />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-muted">
            <Banknote size={18} className="text-mint-dark" aria-hidden /> Se paga con efectivo de «{cuenta?.nombre ?? 'Cajón'}».
          </p>
          <Link href={RUTA_CUENTAS_DINERO} target="_blank" className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-primary ring-1 ring-line hover:bg-track dark:text-dark lg:min-h-9"><Landmark size={16} aria-hidden /> Agregar cuenta de banco</Link>
        </div>
      )}
      {metodos.length === 1 && pago.metodo === 'efectivo' && cuentas.length > 1 && (
        <p className="inline-flex items-center gap-2 text-xs font-medium text-muted">
          <Banknote size={16} className="text-mint-dark" aria-hidden /> Pago en efectivo desde «{cuenta?.nombre ?? 'Cajón'}».
        </p>
      )}
      {metodos.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">Medio de pago</span>
          <Segmentado etiqueta="Cómo paga" valor={pago.metodo} onCambiar={(metodo) => onCambiar({ metodo })}
            opciones={metodos.map((m) => ({ valor: m, texto: TEXTO_METODO[m] }))} />
        </div>
      )}
      {pago.metodo !== 'efectivo' && (
        <Input label="Número de boleta o cheque" value={pago.referencia} onChange={(e) => onCambiar({ referencia: e.target.value })} autoComplete="off" />
      )}
    </div>
  );
}
