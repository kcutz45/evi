/**
 * PantallaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha de un proveedor por pestañas: resumen, compras, precios, por pagar y datos.
 *
 * POR QUÉ EXISTE: Lo mismo estaba repartido en Proveedores, Compras registradas y Por pagar.
 *
 * DEPENDE DE: ficha/Pestanas, compras/proveedor, porPagar/CuentaProveedor, HojaPagarProveedor
 * USADO EN:   app/(erp)/compras/proveedores/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { useCuentaProveedor } from '@/hooks/useCuentaProveedor';
import { RUTA_PROVEEDORES } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import { EstadoErp } from '../../EstadoErp';
import { ID_PANEL_FICHA, idTabFicha, Pestanas } from '../../ficha/Pestanas';
import { CuentaProveedor } from '../porPagar/CuentaProveedor';
import { HojaPagarProveedor } from '../porPagar/HojaPagarProveedor';
import { ComprasProveedor } from './ComprasProveedor';
import { PerfilProveedor } from './PerfilProveedor';
import { PreciosProveedor } from './PreciosProveedor';
import { ResumenProveedor } from './ResumenProveedor';
import { SaldoProveedor } from './SaldoProveedor';

export type PestanaProveedor = 'resumen' | 'compras' | 'precios' | 'por-pagar';

const PESTANAS: { valor: PestanaProveedor; texto: string }[] = [
  { valor: 'resumen', texto: 'Resumen' }, { valor: 'compras', texto: 'Historial de compras' }, { valor: 'precios', texto: 'Precios que cobra' },
  { valor: 'por-pagar', texto: 'Compras por pagar' },
];

const CON_COSTOS: PestanaProveedor[] = ['compras', 'precios'];

interface PantallaProveedorProps {
  companyId: string;
  empresaNombre: string;
  proveedor: Proveedor;
  cuenta: ReturnType<typeof useCuentaProveedor>;
  inicial: PestanaProveedor;
  puedePagar: boolean;
  // Quien compra ya ve los costos en el carrito; los demás roles no ven montos.
  puedeComprar: boolean;
  esDueno: boolean;
  onEditar?: () => void;
  onArchivar?: () => void;
}

function PorPagar({ p }: { p: PantallaProveedorProps }) {
  const { cuenta: c } = p;
  if (c.error) return <EstadoErp tipo="error" titulo="No fue posible cargar la cuenta" mensaje={c.error} onReintentar={c.recargar} />;
  if (!c.data) return <EstadoErp tipo="cargando" />;
  return <CuentaProveedor empresaNombre={p.empresaNombre} estado={c.data} debe={c.debe} esDueno={p.esDueno} anulando={c.anulando} onAnular={c.anular} />;
}

function Contenido({ p, activa }: { p: PantallaProveedorProps; activa: PestanaProveedor }) {
  const comun = { companyId: p.companyId, proveedorId: p.proveedor.id, conIva: p.proveedor.documento === 'general' };
  if (activa === 'compras') return <ComprasProveedor {...comun} />;
  if (activa === 'precios') return <PreciosProveedor {...comun} />;
  if (activa === 'por-pagar') return <PorPagar p={p} />;
  return <ResumenProveedor companyId={p.companyId} proveedor={p.proveedor} veCostos={p.puedeComprar} puedeEditar={p.onEditar !== undefined} />;
}

export function PantallaProveedor(p: PantallaProveedorProps) {
  const { proveedor: x } = p;
  const visibles = PESTANAS.filter((t) => (t.valor === 'por-pagar' ? p.puedePagar : p.puedeComprar || !CON_COSTOS.includes(t.valor)));
  const [elegida, setElegida] = useState(p.inicial);
  const activa = visibles.some((t) => t.valor === elegida) ? elegida : 'resumen';
  const [pagando, setPagando] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 print:hidden">
        <Link href={RUTA_PROVEEDORES} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-muted hover:text-dark lg:min-h-0">
          <ArrowLeft size={15} aria-hidden /> Proveedores
        </Link>
        <PerfilProveedor p={x} onEditar={p.onEditar} onArchivar={p.onArchivar} saldo={(
          <SaldoProveedor p={x} pendientes={p.cuenta.data?.pendientes ?? null} puedePagar={p.puedePagar} puedeComprar={p.puedeComprar} onPagar={() => setPagando(true)} />
        )} />
        <Pestanas etiqueta="Secciones del proveedor" activa={activa} onElegir={setElegida} pestanas={visibles} />
      </div>
      <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)}><Contenido p={p} activa={activa} /></div>
      {pagando && (
        <HojaPagarProveedor companyId={p.companyId} proveedorId={x.id} nombre={x.nombre} onCerrar={() => setPagando(false)} onPagado={p.cuenta.recargar} />
      )}
    </div>
  );
}
