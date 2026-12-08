/**
 * ReporteContador.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Arma la pantalla del reporte para el contador: encabezado,
 *            alerta de papeles, resumen de IVA y las secciones del mes.
 *
 * POR QUÉ EXISTE: La página solo une empresa y hook; aquí se ordena lo
 *            más importante primero (IVA a pagar y papeles que faltan) y
 *            se cubren carga, error y vacío.
 *
 * DEPENDE DE: hooks/useReporteContador.ts, lib/reporteContador.ts,
 *             lib/descargarTexto.ts, components/erp/reportes/*
 * USADO EN:   app/(erp)/reportes-erp/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useReporteContador } from '@/hooks/useReporteContador';
import { editaCuentas } from '@/lib/cuentasDinero';
import { descargarTexto } from '@/lib/descargarTexto';
import { csvLibroCompras, papelesPendientes, type CompraReporte } from '@/lib/reporteContador';
import { RUTA_FACTURAS } from '@/lib/routes';
import { EncabezadoReporte } from './EncabezadoReporte';
import { HojaCorregirIva } from './HojaCorregirIva';
import { LibroCompras } from './LibroCompras';
import { MovimientosReporte } from './MovimientosReporte';
import { PagosProveedores, SaldosCierre } from './PagosYSaldos';
import { ResumenIva } from './ResumenIva';

function generadoEl(iso: string): string {
  return new Date(iso).toLocaleString('es-GT', { timeZone: 'America/Guatemala', dateStyle: 'long', timeStyle: 'short' });
}

function AlertaPapeles({ n }: { n: number }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-card bg-gold-soft p-4 text-gold-ink ring-1 ring-gold">
      <AlertTriangle size={20} className="shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 font-semibold">
        {n === 1 ? 'Falta 1 papel de compras este mes' : `Faltan ${n} papeles de compras este mes`}
      </p>
      <Link href={RUTA_FACTURAS} className="inline-flex min-h-11 items-center rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft md:h-10 md:min-h-0 print:hidden">
        Completarlos
      </Link>
    </div>
  );
}

function ErrorReporte({ onReintentar }: { onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-8 text-center ring-1 ring-line">
      <p className="font-semibold">No pudimos cargar el reporte de este mes.</p>
      <p className="text-sm font-normal text-muted">Revisá el internet e intentá otra vez.</p>
      <button type="button" onClick={onReintentar} className="inline-flex h-11 items-center rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft">
        Reintentar
      </button>
    </div>
  );
}

export function ReporteContador({ companyId }: { companyId: string }) {
  const rep = useReporteContador(companyId);
  const { activa, esDueno } = useEmpresaActual();
  const puedeCorregir = !!activa && editaCuentas(esDueno, activa.roles);
  const [aCorregir, setACorregir] = useState<string | null>(null);
  const cerrarHoja = () => { setACorregir(null); rep.cerrarErrorCorreccion(); };
  const r = rep.data;
  const descargar = () => {
    if (r) descargarTexto(`libro-compras-${rep.mes.slice(0, 7)}.csv`, csvLibroCompras(r.compras));
  };
  const compra = r?.compras.find((c) => c.id === aCorregir);
  const pendientes = r ? papelesPendientes(r.compras) : 0;
  return (
    <div className="flex flex-col gap-5">
      <EncabezadoReporte mes={rep.mes} esActual={rep.esActual} estado={r?.periodo.estado ?? null}
        puedeDescargar={!!r && r.compras.length > 0} onAnterior={rep.anterior} onSiguiente={rep.siguiente} onDescargar={descargar} />
      {rep.error && <ErrorReporte onReintentar={rep.recargar} />}
      {!rep.error && rep.isLoading && <EsqueletoLista />}
      {!rep.error && !rep.isLoading && r && (
        <>
          <p className="-mt-3 text-xs font-normal text-muted">Generado el {generadoEl(r.generado_en)}</p>
          {pendientes > 0 && <AlertaPapeles n={pendientes} />}
          <ResumenIva r={r} />
          <LibroCompras compras={r.compras} puedeCorregir={puedeCorregir} onCorregir={(c: CompraReporte) => setACorregir(c.id)} />
          <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
            <MovimientosReporte dinero={r.dinero} movimientos={r.movimientos} />
            <div className="flex flex-col gap-5">
              <PagosProveedores pagos={r.pagos} />
              <SaldosCierre saldos={r.saldos} />
            </div>
          </div>
        </>
      )}
      {puedeCorregir && compra && (
        <HojaCorregirIva compra={compra} corrigiendo={rep.corrigiendo} error={rep.errorCorreccion}
          onCorregir={rep.corregirIva} onCerrar={cerrarHoja} />
      )}
    </div>
  );
}
