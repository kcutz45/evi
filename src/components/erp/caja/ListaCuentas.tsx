/**
 * ListaCuentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las cuentas de una sola clase (efectivo o bancos): total, cada
 *            cuenta con su saldo, sus movimientos y agregar otra.
 *
 * POR QUÉ EXISTE: Los pagos por transferencia o cheque salen de un banco; los
 *            de efectivo, del cajón o de la caja chica. Van en pantallas
 *            separadas (dueño, 28-dic-2026). Solo pinta.
 *
 * DEPENDE DE: lib/cuentasDinero.ts, ./HojaCuenta.tsx, ./TarjetaBanco.tsx, ./TarjetaCuenta.tsx
 * USADO EN:   ./PantallaCuentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Landmark, Plus } from 'lucide-react';
import { useState } from 'react';
import { useMonto } from '@/hooks/useMontosOcultos';
import { claseDe, TEXTO_CLASE, type ClaseCuenta } from '@/lib/cuentasDinero';
import type { CuentaConSaldo, DatosCuenta, DatosMovimiento, Movimiento } from '@/types/facturas';
import { EsqueletoLista } from '../EsqueletoLista';
import { enCascada } from '../movimiento';
import { VacioErp } from '../VacioErp';
import { HojaCuenta } from './HojaCuenta';
import { ListaMovimientos } from './ListaMovimientos';
import { AsistenteMovimiento } from './movimiento/AsistenteMovimiento';
import { TarjetaBanco } from './TarjetaBanco';
import { TarjetaCuenta } from './TarjetaCuenta';

interface ListaCuentasProps {
  clase: ClaseCuenta;
  // De las dos clases: un traslado puede ir de la caja al banco.
  todas: CuentaConSaldo[];
  movimientos: Movimiento[];
  isLoading: boolean;
  error: string | null;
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

function Cuerpo({ cuentas, ...props }: ListaCuentasProps & { cuentas: CuentaConSaldo[]; onAbrir: (a: Abierta) => void }) {
  const monto = useMonto();
  if (props.isLoading && props.todas.length === 0) return <EsqueletoLista />;
  if (props.error) return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-semibold text-gold-ink">{props.error}</p>;
  if (cuentas.length === 0) return <VacioErp Icon={Landmark} mensaje={TEXTO_CLASE[props.clase].vacio} />;
  const total = cuentas.filter((c) => !c.archivada).reduce((t, c) => t + c.saldo, 0);
  const nombres = new Set(cuentas.map((c) => c.nombre));
  return (
    <>
      <div>
        <p className="text-sm text-muted">{TEXTO_CLASE[props.clase].total}</p>
        <p className="tabular whitespace-nowrap text-3xl font-semibold tracking-tight md:text-4xl">{monto(total)}</p>
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {cuentas.map((c, i) => {
          const comun = { c, className: enCascada(i), onMover: () => props.onAbrir({ hoja: 'movimiento', id: c.id }) };
          return props.clase === 'bancos' ? <TarjetaBanco key={c.id} {...comun} orden={i} onArchivar={() => props.onArchivar(c)} /> : <TarjetaCuenta key={c.id} {...comun} />;
        })}
      </ul>
      <ListaMovimientos movimientos={props.movimientos.filter((m) => nombres.has(m.cuenta) || (m.destino !== null && nombres.has(m.destino)))} />
    </>
  );
}

export function ListaCuentas(props: ListaCuentasProps) {
  const [abierta, setAbierta] = useState<Abierta>(null);
  const cerrar = () => setAbierta(null);
  const texto = TEXTO_CLASE[props.clase];
  const cuentas = props.todas.filter((c) => claseDe(c) === props.clase);
  const cuenta = abierta?.hoja === 'movimiento' ? cuentas.find((c) => c.id === abierta.id) : undefined;
  const Titulo = props.embebida ? 'h2' : 'h1';
  return (
    <div className="flex flex-col gap-4 md:gap-5">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <Titulo className={props.embebida ? 'text-lg font-semibold tracking-tight text-dark' : 'text-xl font-semibold tracking-tight text-dark md:text-3xl'}>{texto.titulo}</Titulo>
          <p className="text-xs text-muted md:text-sm">{texto.detalle}</p>
        </div>
        <button type="button" onClick={() => setAbierta({ hoja: 'nueva' })} className="inline-flex min-h-11 flex-none items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink hover:bg-fuerte-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-10 lg:min-h-0">
          <Plus size={17} aria-hidden /> {texto.agregar}
        </button>
      </header>
      <Cuerpo {...props} cuentas={cuentas} onAbrir={setAbierta} />
      {abierta?.hoja === 'nueva' && <HojaCuenta tipo={texto.nueva} enviando={props.enviando} onGuardar={props.onCrear} onCerrar={cerrar} />}
      {cuenta && (
        <AsistenteMovimiento cuenta={cuenta} destinos={props.todas.filter((c) => !c.archivada && c.id !== cuenta.id)}
          enviando={props.moviendo} error={props.errorMovimiento} onGuardar={(d) => props.onMover(cuenta, d)} onCerrar={cerrar} />
      )}
    </div>
  );
}
