/**
 * ResumenCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La cabecera de Compras registradas: lo que debés en una
 *            frase («Le debés Q4,400.00 a 2 proveedores»), el botón de
 *            registrar compra y tres números que filtran la lista: por
 *            pagar, vencido y papeles por anotar.
 *
 * POR QUÉ EXISTE: Arriba va lo urgente y cada número abre su lista. Va
 *            en un solo bloque con el título (CabeceraPantalla) para que
 *            la lista se vea sin bajar. Solo pinta.
 *
 * DEPENDE DE: components/erp/CabeceraPantalla.tsx, lib/comprasRegistradas.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
import { CalendarClock, FilePlus2, FileWarning, ReceiptText, Wallet } from 'lucide-react';
import Link from 'next/link';
import { ACCION_CABECERA, CabeceraPantalla } from '@/components/erp/CabeceraPantalla';
import type { FiltroCompras, ResumenCompras as Resumen } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_NUEVA_FACTURA, RUTA_PROVEEDORES } from '@/lib/routes';

interface ResumenComprasProps {
  r: Resumen;
  puedeEditar: boolean;
  onFiltro: (f: FiltroCompras) => void;
}

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

function frase(r: Resumen): string {
  if (r.nDebe === 0) return 'Estás al día con tus proveedores.';
  return `Le debés ${formatCurrency(r.debe)} a ${plural(r.nProveedores, 'proveedor', 'proveedores')}.`;
}

export function ResumenCompras({ r, puedeEditar, onFiltro }: ResumenComprasProps) {
  const irAPapeles = () => document.getElementById('papeles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <CabeceraPantalla volver={{ href: RUTA_PROVEEDORES, texto: 'Proveedores' }} Icon={ReceiptText} titulo="Compras registradas" frase={frase(r)}
      accion={puedeEditar && <Link href={RUTA_NUEVA_FACTURA} className={ACCION_CABECERA}><FilePlus2 size={18} aria-hidden /> Registrar compra</Link>}
      numeros={[
        { Icon: Wallet, valor: formatCurrency(r.debe), texto: r.nDebe > 0 ? `Por pagar · ${plural(r.nDebe, 'compra', 'compras')}` : 'Por pagar · al día', onClick: () => onFiltro('debe') },
        { Icon: CalendarClock, valor: formatCurrency(r.vencido), texto: r.nVencidas > 0 ? `Vencido · ${plural(r.nVencidas, 'compra', 'compras')}` : 'Vencido · nada',
          alerta: r.nVencidas > 0, onClick: () => onFiltro('vencidas') },
        { Icon: FileWarning, valor: String(r.nPapeles), texto: r.nPapeles > 0 ? 'Papeles por anotar' : 'Papeles · todo anotado', alerta: r.nPapeles > 0, onClick: irAPapeles },
      ]} />
  );
}
