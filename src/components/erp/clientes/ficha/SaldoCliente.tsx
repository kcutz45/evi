/**
 * SaldoCliente.tsx
 *
 * PROPÓSITO:  Lo primero que se busca en la ficha: cuánto debe el cliente, cuándo
 *             vence, cuánto crédito le queda y el botón para abonar.
 * POR QUÉ EXISTE: Antes eran cuatro cuadros iguales y no se distinguía lo
 *             importante (dueño, 26-dic-2026).
 * DEPENDE DE: lib/fiado.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 */
import { HandCoins } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { enPlural } from '@/lib/catalogo';
import { disponible, fechaCuenta } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { EstadoCuenta } from '@/types/clientes';
import { BarraFicha, ResumenCeleste } from '../../ficha/CabeceraFicha';

const CIEN = 100;

function situacion(estado: EstadoCuenta, debe: number): string {
  if (debe <= 0) return 'No tiene saldo pendiente.';
  const n = estado.pendientes.length;
  const vence = estado.pendientes.map((v) => v.vence).filter((v): v is string => v !== null).sort()[0];
  return `${n} ${enPlural(n, 'venta')} por cobrar${vence ? ` · Vence el ${fechaCuenta(vence)}` : ''}`;
}

export function SaldoCliente({ estado, debe, vencido, onAbonar }: { estado: EstadoCuenta; debe: number; vencido: number; onAbonar: () => void }) {
  const c = estado.cliente;
  const conCredito = c.limite > 0 && !c.bloqueado;
  const usado = conCredito ? Math.min(CIEN, (debe / c.limite) * CIEN) : 0;
  return (
    <ResumenCeleste titulo="Saldo por cobrar" valor={formatCurrency(debe)} detalle={situacion(estado, debe)}
      aviso={vencido > 0 ? `${formatCurrency(vencido)} vencidos` : undefined}>
      {conCredito && (
        <div className="flex flex-col gap-1.5">
          <BarraFicha avance={usado} atender={vencido > 0} />
          <p className="flex justify-between gap-2 text-xs text-muted">Crédito disponible <span className="tabular font-semibold text-dark">{formatCurrency(disponible({ ...c, debe }))}</span></p>
        </div>
      )}
      {!conCredito && <p className="text-xs text-muted">{c.bloqueado ? 'El crédito está bloqueado.' : 'No tiene crédito autorizado.'}</p>}
      {debe > 0 && <Button className="w-full lg:h-9" icon={<HandCoins size={16} aria-hidden />} onClick={onAbonar}>Registrar abono</Button>}
    </ResumenCeleste>
  );
}
