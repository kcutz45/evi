/**
 * RegistrarCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla para registrar la compra de una recepción, toda en
 *            una: documento y número, total del papel y cómo se paga;
 *            al lado (abajo en celular) el total, cómo se paga y un solo
 *            botón «Guardar» (o «Guardar y pagar»), que antes de guardar
 *            muestra el resumen para confirmar (HojaConfirmarCompra).
 *
 * POR QUÉ EXISTE: La recepción la hace bodega; la compra la cierra la
 *            oficina con lo que dio el proveedor (factura, recibos o
 *            nada). Todo viene lleno; el número se puede dejar para
 *            después. Solo pinta: el estado vive en hooks/useCompra.ts.
 *
 * USADO EN:   app/(erp)/compras/facturas/nueva/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { FormaCompra } from '@/hooks/useCompra';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { CuentaDinero } from '@/types/facturas';
import { HojaConfirmarCompra } from './HojaConfirmarCompra';
import { ComoPaga, DeQueRecepcion, Documento, Monto } from './SeccionesCompra';

interface RegistrarCompraProps {
  forma: FormaCompra;
  cuentas: CuentaDinero[];
  onGuardar: () => void;
}

function textoBoton(forma: FormaCompra): string {
  if (forma.enviando) return 'Guardando…';
  if (forma.datos.credito) return 'Guardar compra';
  return `${forma.yaRegistrada ? 'Pagar' : 'Guardar y pagar'} ${formatCurrency(forma.montos.total)}`;
}

function Encabezado() {
  return (
    <header className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-muted">Compras</p>
        <h1 className="text-2xl font-semibold tracking-tight">Registrar compra</h1>
      </div>
      <Link href={RUTA_COMPRAS} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
        <X size={16} aria-hidden /> Cancelar
      </Link>
    </header>
  );
}

// Columna derecha en PC: el total grande, cómo se paga y el botón, siempre a la vista.
function Cierre({ forma, cuentas, onGuardar }: RegistrarCompraProps) {
  return (
    <aside className="flex flex-col gap-5 rounded-sheet bg-surface p-5 shadow-card ring-1 ring-line md:p-6 xl:sticky xl:top-6">
      <div>
        <p className="text-sm font-medium text-muted">Total de la compra</p>
        <p className="tabular whitespace-nowrap text-3xl font-semibold tracking-tight">{formatCurrency(forma.montos.total)}</p>
      </div>
      <ComoPaga forma={forma} cuentas={cuentas} />
      {forma.marcar && forma.falta && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>}
      <div className="flex flex-col gap-2 border-t border-line pt-5">
        <Button size="lg" fullWidth disabled={forma.enviando} onClick={onGuardar}>{textoBoton(forma)}</Button>
        <p className="text-xs font-normal text-muted">
          {forma.datos.credito ? 'Queda la deuda con el proveedor; la paga después desde Compras registradas.' : 'Queda registrada y pagada. No se puede deshacer.'}
        </p>
      </div>
    </aside>
  );
}

export function RegistrarCompra(props: RegistrarCompraProps) {
  const { forma } = props;
  const [confirmando, setConfirmando] = useState(false);
  // Si falta algo, guardar lo marca; si no, primero el resumen.
  const pedir = () => (forma.falta ? props.onGuardar() : setConfirmando(true));
  return (
    <div className="flex w-full flex-col gap-5">
      <Encabezado />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-5 rounded-sheet bg-surface p-5 shadow-card ring-1 ring-line md:p-6">
          <DeQueRecepcion forma={forma} />
          <Documento forma={forma} />
          <Monto forma={forma} />
        </div>
        <Cierre {...props} onGuardar={pedir} />
      </div>
      {confirmando && (
        <HojaConfirmarCompra forma={forma} cuentas={props.cuentas} textoBoton={textoBoton(forma)}
          onConfirmar={props.onGuardar} onCerrar={() => setConfirmando(false)} />
      )}
    </div>
  );
}
