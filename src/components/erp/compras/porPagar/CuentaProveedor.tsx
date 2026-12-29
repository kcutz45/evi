/**
 * CuentaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Por pagar del proveedor: facturas pendientes, pagos
 *            hechos, impresión limpia y anulación de un pago (Dueño).
 *
 * POR QUÉ EXISTE: Punto 24 de docs/ANTIGRAVITY_TAREAS.md. El encabezado
 *            y el botón Pagar los pone la ficha (PantallaProveedor.tsx).
 *
 * DEPENDE DE: FranjaDatos, Button, HojaAnularPago, ListasCuentaProveedor,
 *             lib/dates.ts, lib/porPagar.ts
 * USADO EN:   components/erp/compras/proveedor/PantallaProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { Printer } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { FranjaDatos } from '@/components/erp/ficha/FranjaDatos';
import { Button } from '@/components/ui/Button';
import type { CifraFranja } from '@/lib/cifrasDetalle';
import { fechaConAnio, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { totalVencido } from '@/lib/porPagar';
import { nitProveedor } from '@/lib/porPagarTextos';
import type { EstadoCuentaProveedor, PagoProveedorHecho } from '@/types/porPagar';
import { HojaAnularPago } from './HojaAnularPago';
import { FacturasPorPagar, PagosProveedor } from './ListasCuentaProveedor';

interface CuentaProveedorProps {
  empresaNombre: string;
  estado: EstadoCuentaProveedor;
  debe: number;
  saldoAFavor: number;
  // Lo que no llegó y el saldo a favor (faltantes/FaltantesProveedor.tsx).
  faltantes: ReactNode;
  esDueno: boolean;
  anulando: boolean;
  onAnular: (pagoId: string, motivo: string) => Promise<string | null>;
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

export function CuentaProveedor(p: CuentaProveedorProps) {
  const [aAnular, setAAnular] = useState<PagoProveedorHecho | null>(null);
  const hoy = hoyGT();
  const vencido = totalVencido(p.estado.pendientes, hoy);
  const prov = p.estado.proveedor;
  const cifras: CifraFranja[] = [
    { texto: 'Saldo por pagar', valor: formatCurrency(p.debe) },
    { texto: 'Vencido', valor: formatCurrency(vencido), tono: vencido > 0 ? 'atender' : 'normal' },
    ...(p.saldoAFavor > 0 ? [{ texto: 'Saldo a favor', valor: formatCurrency(p.saldoAFavor) }] : []),
  ];
  return (
    <div className="flex flex-col gap-4 print:bg-white print:text-black">
      <div className="flex flex-col gap-3 print:hidden">
        <FranjaDatos cifras={cifras} etiqueta="Cuenta del proveedor" />
        <Button variant="soft" size="md" className="w-full sm:w-fit sm:self-end" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()}>Imprimir estado de cuenta</Button>
      </div>
      <EncabezadoImpresion empresa={p.empresaNombre} nombre={prov.nombre} nit={prov.nit} hoy={hoy} debe={p.debe} vencido={vencido} />
      <div className="grid gap-5 lg:grid-cols-2 print:block print:space-y-4">
        <FacturasPorPagar pendientes={p.estado.pendientes} hoy={hoy} />
        <PagosProveedor pagos={p.estado.pagos} esDueno={p.esDueno} onAnular={setAAnular} />
      </div>
      {p.faltantes}
      <p className="hidden justify-between border-t border-black/30 pt-3 text-sm font-semibold text-black print:flex">
        <span>Saldo pendiente total</span>
        <span><CifraTabla monto={p.debe} /></span>
      </p>
      {aAnular && p.esDueno && (
        <HojaAnularPago proveedor={prov.nombre} pago={aAnular} anulando={p.anulando}
          onAnular={p.onAnular} onCerrar={() => setAAnular(null)} />
      )}
    </div>
  );
}
