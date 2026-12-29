/**
 * SolicitarFondos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuando la cuenta no alcanza para pagar: solicitar los fondos
 *            al Dueño y ver ahí mismo su respuesta. Al Dueño, en cambio,
 *            le ofrece trasladar dinero.
 *
 * POR QUÉ EXISTE: Pedido del dueño (29-dic-2026): que el cajero pida y a él
 *            le llegue el aviso con el monto y el motivo.
 *
 * DEPENDE DE: hooks/useSolicitudFondos.ts, ProveedorEmpresa, components/ui/Button.tsx
 * USADO EN:   HojaPagarProveedor, HojaMovimientoCaja, TarjetasCompra
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { Button } from '@/components/ui/Button';
import { useSolicitudFondos } from '@/hooks/useSolicitudFondos';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_CUENTAS_DINERO } from '@/lib/routes';
import type { PedidoFondos } from '@/services/erp/fondosService';

const MOTIVO_MAX = 200;
const CAJA = 'flex flex-wrap items-center justify-between gap-2 rounded-tile bg-light px-3.5 py-2.5 text-sm text-dark ring-1 ring-line';

function Solicitud({ companyId, pedido }: { companyId: string; pedido: PedidoFondos }) {
  const s = useSolicitudFondos(companyId, { ...pedido, motivo: pedido.motivo.slice(0, MOTIVO_MAX) });
  const monto = formatCurrency(pedido.monto);
  if (s.estado === 'aprobada') return <p role="status" className={CAJA}>Fondos entregados. Ya puede completar el pago.</p>;
  if (s.estado === 'pendiente') return <p role="status" className={CAJA}>Solicitó {monto} al Dueño. Aquí verá su respuesta.</p>;
  return (
    <div className={CAJA}>
      <span role={s.error ? 'alert' : undefined}>{s.error ?? (s.estado === 'rechazada' ? 'El Dueño rechazó la solicitud.' : `Faltan fondos para pagar ${monto}.`)}</span>
      <Button variant="soft" onClick={() => void s.pedir()} disabled={s.enviando}>{s.enviando ? 'Enviando…' : 'Solicitar fondos'}</Button>
    </div>
  );
}

export function SolicitarFondos(pedido: PedidoFondos) {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa || !pedido.cuentaId || pedido.monto <= 0) return null;
  if (esDueno) {
    return (
      <p className={CAJA}>Traslade dinero a esta cuenta para poder pagar.
        <Link href={RUTA_CUENTAS_DINERO} target="_blank" className="inline-flex min-h-11 items-center font-semibold text-primary underline dark:text-dark lg:min-h-0">Ir a cuentas</Link>
      </p>
    );
  }
  // Otro monto u otra cuenta es otra solicitud.
  return <Solicitud key={`${pedido.cuentaId}|${pedido.monto}`} companyId={activa.id} pedido={pedido} />;
}
