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

import { Banknote, ShoppingCart, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { useCuentaProveedor } from '@/hooks/useCuentaProveedor';
import { nitProveedor } from '@/lib/porPagarTextos';
import { RUTA_COMPRA_DIRECTA, RUTA_PROVEEDORES } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import { ACCION_CABECERA, CabeceraPantalla } from '../../CabeceraPantalla';
import { EstadoErp } from '../../EstadoErp';
import { ID_PANEL_FICHA, idTabFicha, Pestanas } from '../../ficha/Pestanas';
import { CuentaProveedor } from '../porPagar/CuentaProveedor';
import { HojaPagarProveedor } from '../porPagar/HojaPagarProveedor';
import { ComprasProveedor } from './ComprasProveedor';
import { DatosProveedor } from './DatosProveedor';
import { PreciosProveedor } from './PreciosProveedor';
import { ResumenProveedor } from './ResumenProveedor';

export type PestanaProveedor = 'resumen' | 'compras' | 'precios' | 'por-pagar' | 'datos';

const PESTANAS: { valor: PestanaProveedor; texto: string }[] = [
  { valor: 'resumen', texto: 'Resumen' }, { valor: 'compras', texto: 'Compras' }, { valor: 'precios', texto: 'Precios' },
  { valor: 'por-pagar', texto: 'Por pagar' }, { valor: 'datos', texto: 'Datos' },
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
  if (activa === 'datos') return <DatosProveedor p={p.proveedor} onEditar={p.onEditar} onArchivar={p.onArchivar} />;
  return <ResumenProveedor companyId={p.companyId} proveedor={p.proveedor} pendientes={p.cuenta.data?.pendientes ?? null} veCostos={p.puedeComprar} />;
}

function Acciones({ p, onPagar }: { p: PantallaProveedorProps; onPagar: () => void }) {
  return (
    <div className="flex gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
      {p.puedePagar && <Button variant="soft" icon={<Banknote size={16} aria-hidden />} disabled={p.cuenta.debe <= 0} onClick={onPagar}>Pagar</Button>}
      {p.puedeComprar && !p.proveedor.archivado && (
        <Link href={`${RUTA_COMPRA_DIRECTA}?proveedor=${p.proveedor.id}`} className={ACCION_CABECERA}><ShoppingCart size={16} aria-hidden /> Comprar</Link>
      )}
    </div>
  );
}

export function PantallaProveedor(p: PantallaProveedorProps) {
  const { proveedor: x } = p;
  const visibles = PESTANAS.filter((t) => (t.valor === 'por-pagar' ? p.puedePagar : p.puedeComprar || !CON_COSTOS.includes(t.valor)));
  const [elegida, setElegida] = useState(p.inicial);
  const activa = visibles.some((t) => t.valor === elegida) ? elegida : 'resumen';
  const [pagando, setPagando] = useState(false);
  const frase = [nitProveedor(x.nit), x.contacto, x.telefono ? `Tel. ${x.telefono}` : null].filter(Boolean).join(' · ');
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 print:hidden">
        <CabeceraPantalla volver={{ href: RUTA_PROVEEDORES, texto: 'Proveedores' }} Icon={Truck} titulo={x.nombre} frase={frase}
          detalle={x.archivado ? 'archivado' : undefined} numeros={[]} accion={<Acciones p={p} onPagar={() => setPagando(true)} />} />
        <Pestanas etiqueta="Secciones del proveedor" activa={activa} onElegir={setElegida} pestanas={visibles} />
      </div>
      <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)}><Contenido p={p} activa={activa} /></div>
      {pagando && (
        <HojaPagarProveedor companyId={p.companyId} proveedorId={x.id} nombre={x.nombre} onCerrar={() => setPagando(false)} onPagado={p.cuenta.recargar} />
      )}
    </div>
  );
}
