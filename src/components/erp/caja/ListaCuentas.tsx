/**
 * ListaCuentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Cuentas de dinero: cuánto hay en total, cada
 *            cuenta (Cajón, bancos, caja chica) con su saldo y «Movimiento»,
 *            los últimos movimientos con su motivo y agregar cuenta.
 *
 * POR QUÉ EXISTE: Los pagos a proveedores por transferencia o cheque
 *            salen de una cuenta de banco; aquí se crea y se ve su saldo.
 *            Solo pinta: los datos vienen de hooks/useCuentasDinero.ts.
 *
 * DEPENDE DE: lib/cuentasDinero.ts, components/erp/caja/HojaCuenta.tsx
 * USADO EN:   app/(erp)/caja/cuentas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_CAJA } from '@/lib/routes';
import type { CuentaConSaldo, DatosCuenta, DatosMovimiento, Movimiento } from '@/types/facturas';
import { EsqueletoLista } from '../EsqueletoLista';
import { enCascada } from '../movimiento';
import { HojaCuenta } from './HojaCuenta';
import { ListaMovimientos } from './ListaMovimientos';
import { AsistenteMovimiento } from './movimiento/AsistenteMovimiento';
import { TarjetaCuenta } from './TarjetaCuenta';

interface ListaCuentasProps {
  cuentas: CuentaConSaldo[];
  movimientos: Movimiento[];
  isLoading: boolean;
  error: string | null;
  puedeEditar: boolean;
  enviando: boolean;
  onCrear: (d: DatosCuenta) => Promise<boolean>;
  moviendo: boolean;
  errorMovimiento: string | null;
  onMover: (c: CuentaConSaldo, d: DatosMovimiento) => Promise<boolean>;
  onArchivar: (c: CuentaConSaldo) => void;
  embebida?: boolean;
}


// Ventana abierta: agregar cuenta o el movimiento de una cuenta (por id: el saldo se refresca al guardar).
type Abierta = { hoja: 'nueva' } | { hoja: 'movimiento'; id: string } | null;

function Cuerpo(props: ListaCuentasProps & { onAbrir: (a: Abierta) => void }) {
  const { cuentas, isLoading, error } = props;
  if (isLoading && cuentas.length === 0) return <EsqueletoLista />;
  if (error) return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-semibold text-gold-ink">{error}</p>;
  const total = cuentas.filter((c) => !c.archivada).reduce((t, c) => t + c.saldo, 0);
  const sinBanco = !cuentas.some((c) => c.tipo === 'banco' && !c.archivada);
  return (
    <>
      <div className="rounded-card bg-surface p-5 shadow-card ring-1 ring-line">
        <p className="text-sm font-medium text-muted">Saldo consolidado en cuentas</p>
        <p className="tabular whitespace-nowrap text-3xl font-semibold tracking-tight">{formatCurrency(total)}</p>
        {sinBanco && <p className="mt-1 text-sm font-normal text-gold-ink">Aún no hay una cuenta bancaria registrada. Los pagos con tarjeta, transferencia o a proveedores requieren una cuenta bancaria.</p>}
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {cuentas.map((c, i) => <TarjetaCuenta key={c.id} c={c} puedeEditar={props.puedeEditar} className={enCascada(i)} onMover={() => props.onAbrir({ hoja: 'movimiento', id: c.id })} onArchivar={() => props.onArchivar(c)} />)}
      </ul>
      <ListaMovimientos movimientos={props.movimientos} />
    </>
  );
}

export function ListaCuentas(props: ListaCuentasProps) {
  const [abierta, setAbierta] = useState<Abierta>(null);
  const cerrar = () => setAbierta(null);
  const cuenta = abierta?.hoja === 'movimiento' ? props.cuentas.find((c) => c.id === abierta.id) : undefined;
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {!props.embebida && (
            <Link href={RUTA_CAJA} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-dark lg:min-h-0"><ArrowLeft size={14} aria-hidden /> Caja</Link>
          )}
          <h2 className={props.embebida ? 'text-lg font-semibold tracking-tight text-dark' : 'text-2xl font-semibold tracking-tight text-dark'}>
            Cuentas y bancos
          </h2>
          <p className="text-sm font-normal text-muted">Saldos y movimientos de caja, cuentas bancarias y caja chica.</p>
        </div>
        {props.puedeEditar && (
          <button type="button" onClick={() => setAbierta({ hoja: 'nueva' })} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
            <Plus size={17} aria-hidden /> Agregar cuenta
          </button>
        )}
      </header>
      <Cuerpo {...props} onAbrir={setAbierta} />
      {abierta?.hoja === 'nueva' && <HojaCuenta enviando={props.enviando} onGuardar={props.onCrear} onCerrar={cerrar} />}
      {cuenta && (
        <AsistenteMovimiento cuenta={cuenta} destinos={props.cuentas.filter((c) => !c.archivada && c.id !== cuenta.id)}
          enviando={props.moviendo} error={props.errorMovimiento} onGuardar={(d) => props.onMover(cuenta, d)} onCerrar={cerrar} />
      )}
    </div>
  );
}
