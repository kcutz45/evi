/**
 * ResumenCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Encabezado del Historial de compras: lo comprado en el mes y los documentos por anotar.
 *
 * POR QUÉ EXISTE: La deuda se ve solo en «Créditos activos» (dueño, 28-dic-2026; docs/PROPUESTA_COMPRAS.md).
 *
 * DEPENDE DE: CabeceraPantalla, lib/comprasRegistradas.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
import { FilePlus2, FileWarning, ReceiptText, ShoppingCart, Wallet } from 'lucide-react';
import Link from 'next/link';
import { ACCION_CABECERA, CabeceraPantalla } from '@/components/erp/CabeceraPantalla';
import type { ResumenCompras as Resumen } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_COMPRAS, RUTA_NUEVA_FACTURA } from '@/lib/routes';

export function ResumenCompras({ r, puedeEditar }: { r: Resumen; puedeEditar: boolean }) {
  const irAPapeles = () => document.getElementById('papeles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <CabeceraPantalla volver={{ href: RUTA_COMPRAS, texto: 'Resumen de compras' }} Icon={ReceiptText} titulo="Historial de compras" frase="Total de compras registradas."
      accion={puedeEditar && <Link href={RUTA_NUEVA_FACTURA} className={ACCION_CABECERA}><FilePlus2 size={18} aria-hidden /> Registrar compra</Link>}
      numeros={[
        { Icon: Wallet, valor: formatCurrency(r.mes), texto: 'Comprado este mes' },
        { Icon: ShoppingCart, valor: String(r.nMes), texto: r.nMes === 1 ? 'Compra del mes' : 'Compras del mes' },
        { Icon: FileWarning, valor: String(r.nPapeles), texto: r.nPapeles > 0 ? 'Documentos por registrar' : 'Documentos al día', alerta: r.nPapeles > 0, onClick: irAPapeles },
      ]} />
  );
}
