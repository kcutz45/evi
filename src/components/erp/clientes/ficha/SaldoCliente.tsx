/**
 * SaldoCliente.tsx
 *
 * PROPÓSITO:  Lo primero que se busca en la ficha: cuánto debe el cliente, cuándo
 *             vence y cuánto crédito le queda.
 * POR QUÉ EXISTE: Antes eran cuatro cuadros iguales y no se distinguía lo
 *             importante (dueño, 26-dic-2026).
 * DEPENDE DE: lib/fiado.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 */
import { enPlural } from '@/lib/catalogo';
import { disponible, estaVencida, fechaCuenta } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { EstadoCuenta } from '@/types/clientes';
import { BarraFicha, ResumenCeleste } from '../../ficha/CabeceraFicha';

const CIEN = 100;

function situacion(estado: EstadoCuenta, debe: number): string {
  if (debe <= 0) return 'No tiene saldo pendiente.';
  const n = estado.pendientes.length;
  const vence = estado.pendientes.map((v) => v.vence).filter((v): v is string => v !== null).sort()[0];
  return `${n} ${enPlural(n, 'venta')} por cobrar${vence ? ` · ${estaVencida(vence) ? 'Venció' : 'Vence'} el ${fechaCuenta(vence)}` : ''}`;
}

// Lo vencido manda; si no hay, pasarse del límite también se avisa.
function avisoDe(vencido: number, excede: number): string | undefined {
  if (vencido > 0) return `${formatCurrency(vencido)} vencidos`;
  return excede > 0 ? `Supera su límite por ${formatCurrency(excede)}` : undefined;
}

export function SaldoCliente({ estado, debe, vencido }: { estado: EstadoCuenta; debe: number; vencido: number }) {
  const c = estado.cliente;
  const conCredito = c.limite > 0 && !c.bloqueado;
  const excede = conCredito ? debe - c.limite : 0;
  const usado = conCredito ? Math.min(CIEN, (debe / c.limite) * CIEN) : 0;
  return (
    <ResumenCeleste titulo="Saldo por cobrar" valor={formatCurrency(debe)} detalle={situacion(estado, debe)}
      aviso={avisoDe(vencido, excede)}
      segundo={conCredito ? { titulo: 'Crédito disponible', valor: formatCurrency(disponible({ ...c, debe })) } : undefined}>
      {conCredito && <div className="flex flex-col gap-1"><BarraFicha avance={usado} atender={vencido > 0 || excede > 0} /><p className="tabular text-xs text-muted">Límite {formatCurrency(c.limite)}</p></div>}
      {!conCredito && <p className="text-xs text-muted">{c.bloqueado ? 'El crédito está bloqueado.' : 'No tiene crédito autorizado.'}</p>}
    </ResumenCeleste>
  );
}
