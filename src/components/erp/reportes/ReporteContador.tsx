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
import { Button } from '@/components/ui/Button';
import { useIrAlAncla } from '@/hooks/useIrAlAncla';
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
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-card bg-gold-soft p-4 text-gold-ink ring-1 ring-gold print:break-inside-avoid print:bg-white print:text-black print:ring-black/25">
      <AlertTriangle size={20} className="shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 font-semibold">
        {n === 1 ? 'Falta 1 comprobante de compras este mes' : `Faltan ${n} comprobantes de compras este mes`}
      </p>
      <Link href={RUTA_FACTURAS} className="inline-flex min-h-11 items-center rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0 print:hidden">
        Completarlos
      </Link>
    </div>
  );
}

function ErrorReporte({ onReintentar }: { onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-8 text-center text-gold-ink print:bg-white print:text-black print:ring-1 print:ring-black/20">
      <p className="font-semibold">No fue posible cargar el reporte de este mes.</p>
      <p className="text-sm font-normal">Revise el internet e intente otra vez.</p>
      <Button variant="soft" onClick={onReintentar} className="print:hidden">Reintentar</Button>
    </div>
  );
}

function DetalleMes({ r, puedeCorregir, onCorregir }: {
  r: NonNullable<ReturnType<typeof useReporteContador>['data']>;
  puedeCorregir: boolean;
  onCorregir: (id: string) => void;
}) {
  useIrAlAncla(true);
  const pendientes = papelesPendientes(r.compras);
  return (
    <>
      <p className="-mt-3 text-xs font-normal text-muted print:text-black/75">Generado el {generadoEl(r.generado_en)}</p>
      {pendientes > 0 && <AlertaPapeles n={pendientes} />}
      <ResumenIva r={r} />
      <LibroCompras compras={r.compras} puedeCorregir={puedeCorregir} onCorregir={(c: CompraReporte) => onCorregir(c.id)} />
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <MovimientosReporte dinero={r.dinero} movimientos={r.movimientos} />
        <div className="flex flex-col gap-5">
          <PagosProveedores pagos={r.pagos} />
          <SaldosCierre saldos={r.saldos} />
        </div>
      </div>
    </>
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
  return (
    <div className="flex flex-col gap-5">
      <EncabezadoReporte mes={rep.mes} esActual={rep.esActual} estado={r?.periodo.estado ?? null}
        empresa={activa ? { nombre: activa.nombre, nit: activa.nit } : null}
        puedeDescargar={!!r && r.compras.length > 0} onAnterior={rep.anterior} onSiguiente={rep.siguiente} onDescargar={descargar} />
      {rep.error && <ErrorReporte onReintentar={rep.recargar} />}
      {!rep.error && rep.isLoading && <EsqueletoLista />}
      {!rep.error && !rep.isLoading && r && <DetalleMes r={r} puedeCorregir={puedeCorregir} onCorregir={setACorregir} />}
      {puedeCorregir && compra && (
        <HojaCorregirIva compra={compra} corrigiendo={rep.corrigiendo} error={rep.errorCorreccion}
          onCorregir={rep.corregirIva} onCerrar={cerrarHoja} />
      )}
    </div>
  );
}
