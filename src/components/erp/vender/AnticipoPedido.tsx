/**
 * AnticipoPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El anticipo de un pedido: escondido hasta que se pide, y con las
 *            mismas preguntas que un abono.
 *
 * POR QUÉ EXISTE: Es opcional; a la vista siempre alargaba la hoja.
 *
 * DEPENDE DE: components/ui (CampoMonto), clientes/CamposDinero, lib/pedidosCliente.ts
 * USADO EN:   components/erp/vender/HojaPedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CampoMonto } from '@/components/ui/CampoMonto';
import type { FormaAbono } from '@/lib/fiado';
import { escribirMonto } from '@/lib/formatCurrency';
import { FORMA_DINERO } from '@/lib/pedidosCliente';
import type { CuentaDinero } from '@/types/facturas';
import { CamposDinero } from '../clientes/CamposDinero';

const ENLACE = 'min-h-11 self-start text-sm font-medium text-primary underline-offset-2 hover:underline dark:text-dark lg:min-h-9';

export function AnticipoPedido({ anticipo, cuentas, onCambiar }: {
  anticipo: FormaAbono | null; cuentas: CuentaDinero[]; onCambiar: (a: FormaAbono | null) => void;
}) {
  if (!anticipo) return <button type="button" className={ENLACE} onClick={() => onCambiar(FORMA_DINERO)}>Recibir un anticipo</button>;
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      <CampoMonto etiqueta="Anticipo" valor={anticipo.monto} autoFocus onCambiar={(t) => onCambiar({ ...anticipo, monto: escribirMonto(t, anticipo.monto) })} />
      <CamposDinero f={anticipo} cuentas={cuentas} errorCuentas={null} onCambiar={(x) => onCambiar({ ...anticipo, ...x })} />
      <button type="button" className={ENLACE} onClick={() => onCambiar(null)}>Sin anticipo</button>
    </div>
  );
}
