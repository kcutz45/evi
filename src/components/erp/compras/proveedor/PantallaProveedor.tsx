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

import { BadgeDollarSign, Banknote, ClipboardList, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import type { useFaltantesProveedor } from '@/hooks/useFaltantes';
import type { useCuentaProveedor } from '@/hooks/useCuentaProveedor';
import { totalPendiente } from '@/lib/porPagar';
import { RUTA_PROVEEDORES } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import { EstadoErp } from '../../EstadoErp';
import { MarcoFicha } from '../../ficha/MarcoFicha';
import { NavFicha, type SeccionFicha } from '../../ficha/NavFicha';
import { FaltantesProveedor } from '../faltantes/FaltantesProveedor';
import { CuentaProveedor } from '../porPagar/CuentaProveedor';
import { HojaPagarProveedor } from '../porPagar/HojaPagarProveedor';
import { AccionesProveedor } from './AccionesProveedor';
import { ComprasProveedor } from './ComprasProveedor';
import { PerfilProveedor } from './PerfilProveedor';
import { PreciosProveedor } from './PreciosProveedor';
import { ResumenProveedor } from './ResumenProveedor';
import { SaldoProveedor } from './SaldoProveedor';

export type PestanaProveedor = 'resumen' | 'compras' | 'precios' | 'por-pagar';

const PESTANAS: SeccionFicha<PestanaProveedor>[] = [
  { valor: 'resumen', texto: 'Resumen', corto: 'Resumen', Icon: ClipboardList },
  { valor: 'compras', texto: 'Historial de compras', corto: 'Compras', Icon: ShoppingCart },
  { valor: 'precios', texto: 'Precios que cobra', corto: 'Precios', Icon: BadgeDollarSign },
  { valor: 'por-pagar', texto: 'Saldo por pagar', corto: 'Saldo', Icon: Banknote },
];

const CON_COSTOS: PestanaProveedor[] = ['compras', 'precios'];

interface PantallaProveedorProps {
  companyId: string;
  empresaNombre: string;
  proveedor: Proveedor;
  cuenta: ReturnType<typeof useCuentaProveedor>;
  // Lo que no llegó y el saldo a favor (61_faltantes_proveedor.sql).
  faltantes: ReturnType<typeof useFaltantesProveedor>;
  puedeDeshacer: boolean;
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
  const recargar = () => { c.recargar(); p.faltantes.recargar(); };
  const faltantes = (
    <FaltantesProveedor companyId={p.companyId} proveedor={p.proveedor.nombre} faltantes={p.faltantes} pendientes={c.data.pendientes}
      puedeDeshacer={p.puedeDeshacer} onCambio={recargar} />
  );
  return <CuentaProveedor faltantes={faltantes} saldoAFavor={p.faltantes.saldo} empresaNombre={p.empresaNombre} estado={c.data} debe={c.debe} esDueno={p.esDueno} anulando={c.anulando} onAnular={c.anular} />;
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
  const pendientes = p.cuenta.data?.pendientes ?? null;
  return (
    <>
      <MarcoFicha volver={{ href: RUTA_PROVEEDORES, texto: 'Proveedores' }} nombre={x.nombre} activa={activa}
        acciones={<AccionesProveedor p={x} debe={p.puedePagar && totalPendiente(pendientes ?? []) > 0} puedeComprar={p.puedeComprar}
          onEditar={p.onEditar} onArchivar={p.onArchivar} onPagar={() => setPagando(true)} />}
        perfil={<PerfilProveedor p={x} resumen={<SaldoProveedor p={x} pendientes={pendientes} puedePagar={p.puedePagar} />} />}
        secciones={<NavFicha etiqueta="Secciones del proveedor" activa={activa} onElegir={setElegida} secciones={visibles} />}>
        <Contenido p={p} activa={activa} />
      </MarcoFicha>
      {pagando && (
        <HojaPagarProveedor companyId={p.companyId} proveedorId={x.id} nombre={x.nombre} onCerrar={() => setPagando(false)} onPagado={p.cuenta.recargar} />
      )}
    </>
  );
}
