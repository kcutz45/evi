/**
 * SaldoProveedor.tsx
 *
 * PROPÓSITO:  Recuadro con lo que se le debe al proveedor, lo vencido y los botones
 *             Comprar y Pagar. Sin permiso de ver deudas, solo invita a comprar.
 * POR QUÉ EXISTE: Es la pareja de SaldoCliente: mismo lugar y misma lectura.
 * DEPENDE DE: lib/porPagar.ts
 * USADO EN:   compras/proveedor/PantallaProveedor.tsx
 */
import { Banknote, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { enPlural } from '@/lib/catalogo';
import { hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { totalPendiente, totalVencido } from '@/lib/porPagar';
import { textoCredito } from '@/lib/proveedores';
import { RUTA_COMPRA_DIRECTA } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import type { DocumentoPorPagar } from '@/types/porPagar';
import { ResumenCeleste } from '../../ficha/CabeceraFicha';

interface SaldoProveedorProps {
  p: Proveedor;
  // null: el rol no ve lo que se debe, o todavía carga.
  pendientes: DocumentoPorPagar[] | null;
  puedePagar: boolean;
  puedeComprar: boolean;
  onPagar: () => void;
}

function situacion(pendientes: DocumentoPorPagar[]): string {
  if (pendientes.length === 0) return 'No tiene saldo pendiente.';
  return `${pendientes.length} ${enPlural(pendientes.length, 'compra')} por pagar`;
}

export function SaldoProveedor({ p, pendientes, puedePagar, puedeComprar, onPagar }: SaldoProveedorProps) {
  const debe = totalPendiente(pendientes ?? []);
  const vencido = totalVencido(pendientes ?? [], hoyGT());
  return (
    <ResumenCeleste titulo={puedePagar ? 'Saldo por pagar' : 'Forma de pago'}
      valor={!puedePagar ? textoCredito(p.diasCredito) : pendientes ? formatCurrency(debe) : '…'}
      detalle={puedePagar && pendientes ? situacion(pendientes) : undefined}
      aviso={puedePagar && vencido > 0 ? `${formatCurrency(vencido)} vencidos` : undefined}>
      <div className="flex flex-wrap gap-2 empty:hidden">
        {puedeComprar && !p.archivado && (
          <Link href={`${RUTA_COMPRA_DIRECTA}?proveedor=${p.id}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-tile bg-fuerte px-3 text-sm font-medium text-fuerte-ink hover:bg-fuerte-soft lg:h-9 lg:min-h-0">
            <ShoppingCart size={16} aria-hidden /> Comprar
          </Link>
        )}
        {puedePagar && debe > 0 && <Button variant="soft" className="flex-1 whitespace-nowrap px-3 lg:h-9" icon={<Banknote size={16} aria-hidden />} onClick={onPagar}>Registrar pago</Button>}
      </div>
    </ResumenCeleste>
  );
}
