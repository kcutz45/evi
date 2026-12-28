/**
 * SaldoProveedor.tsx
 *
 * PROPÓSITO:  Recuadro con lo que se le debe al proveedor y lo vencido. Sin permiso
 *             de ver deudas, solo dice su forma de pago.
 * POR QUÉ EXISTE: Es la pareja de SaldoCliente: mismo lugar y misma lectura.
 * DEPENDE DE: lib/porPagar.ts
 * USADO EN:   compras/proveedor/PantallaProveedor.tsx
 */
import { enPlural } from '@/lib/catalogo';
import { hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { totalPendiente, totalVencido } from '@/lib/porPagar';
import { textoCredito } from '@/lib/proveedores';
import type { Proveedor } from '@/types/compras';
import type { DocumentoPorPagar } from '@/types/porPagar';
import { ResumenCeleste } from '../../ficha/CabeceraFicha';

interface SaldoProveedorProps {
  p: Proveedor;
  // null: el rol no ve lo que se debe, o todavía carga.
  pendientes: DocumentoPorPagar[] | null;
  puedePagar: boolean;
}

function situacion(pendientes: DocumentoPorPagar[]): string {
  if (pendientes.length === 0) return 'No tiene saldo pendiente.';
  return `${pendientes.length} ${enPlural(pendientes.length, 'compra')} por pagar`;
}

export function SaldoProveedor({ p, pendientes, puedePagar }: SaldoProveedorProps) {
  const debe = totalPendiente(pendientes ?? []);
  const vencido = totalVencido(pendientes ?? [], hoyGT());
  return (
    <ResumenCeleste titulo={puedePagar ? 'Saldo por pagar' : 'Forma de pago'}
      valor={!puedePagar ? textoCredito(p.diasCredito) : pendientes ? formatCurrency(debe) : '…'}
      detalle={puedePagar && pendientes ? situacion(pendientes) : undefined}
      aviso={puedePagar && vencido > 0 ? `${formatCurrency(vencido)} vencidos` : undefined} />
  );
}
