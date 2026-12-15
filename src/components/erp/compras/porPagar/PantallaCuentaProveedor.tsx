/**
 * PantallaCuentaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Estado de cuenta de un proveedor (/compras/por-pagar/[id]):
 *            deuda total y vencida, facturas pendientes, pagos hechos,
 *            botón Pagar, impresión limpia y anulación de pago (Dueño).
 *
 * POR QUÉ EXISTE: Punto 24 de docs/ANTIGRAVITY_TAREAS.md. Sigue el modelo
 *            de PantallaCuentaCliente.tsx sin tocar hooks ni SQL.
 *
 * DEPENDE DE: CabeceraPantalla, Button, HojaPagarProveedor,
 *             HojaAnularPago, ListasCuentaProveedor, lib/dates.ts,
 *             lib/porPagar.ts, lib/porPagarTextos.ts
 * USADO EN:   app/(erp)/compras/por-pagar/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, Banknote, Printer, Truck, Wallet } from 'lucide-react';
import { useState } from 'react';
import { CabeceraPantalla, type NumeroCabecera } from '@/components/erp/CabeceraPantalla';
import { Button } from '@/components/ui/Button';
import { fechaConAnio, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { totalVencido } from '@/lib/porPagar';
import { nitProveedor } from '@/lib/porPagarTextos';
import { textoCredito } from '@/lib/proveedores';
import { RUTA_POR_PAGAR } from '@/lib/routes';
import type { EstadoCuentaProveedor, PagoProveedorHecho } from '@/types/porPagar';
import { HojaAnularPago } from './HojaAnularPago';
import { HojaPagarProveedor } from './HojaPagarProveedor';
import { FacturasPorPagar, PagosProveedor } from './ListasCuentaProveedor';

interface PantallaCuentaProveedorProps {
  companyId: string;
  empresaNombre: string;
  estado: EstadoCuentaProveedor;
  debe: number;
  esDueno: boolean;
  anulando: boolean;
  onAnular: (pagoId: string, motivo: string) => Promise<string | null>;
  onRecargar: () => void;
}

function fraseProveedor(e: EstadoCuentaProveedor): string {
  const { nit, telefono, diasCredito } = e.proveedor;
  return [nitProveedor(nit), telefono ? `Tel. ${telefono}` : null, textoCredito(diasCredito)].filter(Boolean).join(' · ');
}

function EncabezadoImpresion({ empresa, nombre, nit, hoy, debe, vencido }: {
  empresa: string; nombre: string; nit: string; hoy: string; debe: number; vencido: number;
}) {
  return (
    <div className="hidden border-b border-black/30 pb-3 print:block">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted print:text-black/75">{empresa} · Estado de cuenta de proveedor</p>
          <h1 className="text-2xl font-semibold text-dark print:text-black">{nombre}</h1>
          <p className="text-xs text-muted print:text-black/75">{nitProveedor(nit)} · Emitido el {fechaConAnio(hoy)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted print:text-black/75">Total que se debe</p>
          <p className="tabular whitespace-nowrap text-xl font-semibold text-dark print:text-black">{formatCurrency(debe)}</p>
          {vencido > 0 && <p className="tabular whitespace-nowrap text-xs font-medium text-gold-ink print:text-black">Vencido: {formatCurrency(vencido)}</p>}
        </div>
      </div>
    </div>
  );
}

const nada = () => undefined;

function AccionesCuenta({ debe, onPagar }: { debe: number; onPagar: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" size="md" icon={<Banknote size={16} aria-hidden />} disabled={debe <= 0} onClick={onPagar}>
        Pagar
      </Button>
      <Button variant="soft" size="md" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()}>
        Imprimir
      </Button>
    </div>
  );
}

export function PantallaCuentaProveedor(p: PantallaCuentaProveedorProps) {
  const [pagando, setPagando] = useState(false);
  const [aAnular, setAAnular] = useState<PagoProveedorHecho | null>(null);
  const hoy = hoyGT();
  const vencido = totalVencido(p.estado.pendientes, hoy);
  const prov = p.estado.proveedor;
  const numeros: NumeroCabecera[] = [
    { Icon: Wallet, valor: formatCurrency(p.debe), texto: 'Debe', onClick: nada },
    ...(vencido > 0 ? [{ Icon: AlertTriangle, valor: formatCurrency(vencido), texto: 'Vencido', alerta: true, onClick: nada }] : []),
  ];

  return (
    <div className="flex flex-col gap-3 md:gap-4 lg:gap-5 print:bg-white print:text-black">
      <div className="print:hidden">
        <CabeceraPantalla volver={{ href: RUTA_POR_PAGAR, texto: 'Por pagar' }} Icon={Truck} titulo={prov.nombre}
          frase={fraseProveedor(p.estado)} detalle={prov.archivado ? 'archivado' : undefined} numeros={numeros}
          accion={<AccionesCuenta debe={p.debe} onPagar={() => setPagando(true)} />} />
      </div>
      <EncabezadoImpresion empresa={p.empresaNombre} nombre={prov.nombre} nit={prov.nit} hoy={hoy} debe={p.debe} vencido={vencido} />
      <div className="grid gap-5 lg:grid-cols-2 print:block print:space-y-4">
        <FacturasPorPagar pendientes={p.estado.pendientes} hoy={hoy} />
        <PagosProveedor pagos={p.estado.pagos} esDueno={p.esDueno} onAnular={setAAnular} />
      </div>
      <p className="hidden justify-between border-t border-black/30 pt-3 text-sm font-semibold text-black print:flex">
        <span>Saldo pendiente total</span>
        <span className="tabular">{formatCurrency(p.debe)}</span>
      </p>
      {pagando && (
        <HojaPagarProveedor companyId={p.companyId} proveedorId={prov.id} nombre={prov.nombre}
          onCerrar={() => setPagando(false)} onPagado={p.onRecargar} />
      )}
      {aAnular && p.esDueno && (
        <HojaAnularPago proveedor={prov.nombre} pago={aAnular} anulando={p.anulando}
          onAnular={p.onAnular} onCerrar={() => setAAnular(null)} />
      )}
    </div>
  );
}
