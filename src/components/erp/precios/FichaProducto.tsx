/**
 * FichaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha única de un producto: a la izquierda qué es y sus
 *            menú; a la derecha la sección elegida. Al editar cambia
 *            el color y quedan solo las secciones que se pueden cambiar.
 *
 * POR QUÉ EXISTE: Fase 2b. Desde la lista de productos se entra aquí a
 *            revisar o cambiar precios sin volver a crear el producto.
 *
 * DEPENDE DE: components/erp/precios/PreciosProducto.tsx, productos/ficha/*,
 *             components/erp/productos/CategoriaFicha.tsx,
 *             components/erp/productos/CodigosProducto.tsx,
 *             components/erp/productos/CostoProducto.tsx,
 *             components/erp/productos/variantes/VariantesProducto.tsx
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useState } from 'react';
import { nombreCategoria } from '@/lib/categorias';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useVeCostos } from '@/hooks/useVeCostos';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import { cn } from '@/lib/cn';
import { RUTA_PRODUCTOS, RUTA_REPORTES_ERP } from '@/lib/routes';
import type { Categoria } from '@/types/categorias';
import type { Escala, FichaProducto as Ficha, ListaPrecios } from '@/types/precios';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { CategoriaFicha } from '../productos/CategoriaFicha';
import { CodigosProducto } from '../productos/CodigosProducto';
import { CostoProducto, type AccionesPresentacion } from '../productos/CostoProducto';
import { ComprasFicha } from '../productos/ficha/ComprasFicha';
import { EstadisticasFicha } from '../productos/ficha/EstadisticasFicha';
import { HistorialPrecios } from '../productos/ficha/HistorialPrecios';
import { ID_PANEL_FICHA, idTabFicha } from '../ficha/Pestanas';
import { PerfilProducto } from '../productos/ficha/PerfilProducto';
import { PestanasFicha, SECCION, type PestanaFicha } from '../productos/ficha/PestanasFicha';
import { ResumenFicha } from '../productos/ficha/ResumenFicha';
import { VariantesProducto } from '../productos/variantes/VariantesProducto';
import { PreciosProducto } from './PreciosProducto';

interface FichaProductoProps {
  companyId: string;
  ficha: Ficha;
  listas: ListaPrecios[];
  categorias: Categoria[];
  puedeEditarPrecios: boolean;
  puedeEditarCatalogo: boolean;
  onCategoria: (categoriaId: string | null) => Promise<void>;
  onGuardar: (clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>;
  onVendible: (presentaciones: string[], vendible: boolean) => Promise<void>;
  presentaciones: AccionesPresentacion;
  onNuevoCodigo: (presentacionId: string, codigo: string | null) => Promise<void>;
  onQuitarCodigo: (barcodeId: string) => Promise<void>;
  // null = no maneja precios: no escribe el costo estimado.
  onCostoEstimado: ((costo: number) => Promise<void>) | null;
  onAgregarVariante: () => void;
  onEditarVariante: (varianteId: string) => void;
  // Ajuste / Merma / Traslado, junto a «Editar».
  acciones: ReactNode;
  movimientos: ReactNode;
  lotes: ReactNode;
}

// Lo que se puede cambiar: al editar se ocultan las pestañas de solo consulta.
const EDITABLES: PestanaFicha[] = ['resumen', 'precios', 'variantes'];

// Estadísticas suma ventas en dinero: la base solo las da a quien ve reportes.
function pestanasDe(veCostos: boolean, veReportes: boolean, veExistencias: boolean, editando: boolean): PestanaFicha[] {
  if (editando) return EDITABLES;
  return ['resumen', 'precios', ...(veReportes ? ['estadisticas' as const] : []), ...(veCostos ? ['compras' as const] : []), ...(veExistencias ? ['movimientos' as const] : []), 'variantes'];
}

export function FichaProducto(props: FichaProductoProps) {
  const { ficha, acciones, ...resto } = props;
  // Se abre en modo consulta: los cambios piden tocar "Editar" primero.
  const [editando, setEditando] = useState(false);
  const [elegida, setElegida] = useState<PestanaFicha>('resumen');
  // Desde Inventario se llega directo a los movimientos (rutaKardex).
  useEffect(() => { if (window.location.hash === '#movimientos') setElegida('movimientos'); }, []);
  const puede = resto.puedeEditarPrecios || resto.puedeEditarCatalogo;
  const veCostos = useVeCostos();
  const conExistencias = useVeExistencias();
  const veReportes = useAccesoErp()(RUTA_REPORTES_ERP);
  const pestanas = pestanasDe(veCostos, veReportes, conExistencias, editando);
  const activa = pestanas.includes(elegida) ? elegida : 'resumen';
  return (
    <div className={cn('flex flex-col gap-4', editando && 'rounded-card bg-gold-soft/50 p-3 ring-2 ring-gold md:p-5')}>
      <Link href={RUTA_PRODUCTOS} className="-mb-2 inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0">
        <ArrowLeft size={15} aria-hidden /> Productos
      </Link>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="este producto" />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-5 xl:grid-cols-[18rem_minmax(0,1fr)]">
        {/* En PC, columna fija; en teléfono solo las secciones quedan pegadas arriba. */}
        <div className="contents lg:sticky lg:top-0 lg:flex lg:flex-col lg:gap-3">
          <PerfilProducto ficha={ficha} />
          <div className="sticky -top-1.5 z-20 lg:static"><PestanasFicha pestanas={pestanas} activa={activa} onElegir={setElegida} /></div>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <EncabezadoSeccion titulo={SECCION[activa].texto}>
            {!editando && acciones}
            {puede && <BotonEditar editando={editando} onCambiar={setEditando} />}
          </EncabezadoSeccion>
          <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)}>
            <Contenido {...props} pestana={activa} editando={editando} veCostos={veCostos} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Dónde está y qué puede hacer.
function EncabezadoSeccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p aria-hidden className="hidden text-lg font-semibold tracking-tight text-dark sm:block lg:text-xl">{titulo}</p>
      <div className="sin-barra -my-1 flex w-full gap-2 overflow-x-auto px-px py-1 empty:hidden sm:w-auto [&>*]:flex-auto [&>*]:whitespace-nowrap sm:[&>*]:flex-none">{children}</div>
    </div>
  );
}

function Contenido({ pestana, editando, veCostos, ...p }: FichaProductoProps & { pestana: PestanaFicha; editando: boolean; veCostos: boolean }) {
  const { ficha, companyId } = p;
  const editaCat = p.puedeEditarCatalogo && editando;
  if (pestana === 'estadisticas') return <EstadisticasFicha companyId={companyId} ficha={ficha} />;
  if (pestana === 'compras') return <ComprasFicha companyId={companyId} ficha={ficha} />;
  if (pestana === 'movimientos') return p.movimientos;
  if (pestana === 'precios') {
    return (
      <div className="flex flex-col gap-5">
        <Precios {...p} editando={editando} veCostos={veCostos} />
        {veCostos && !editando && <HistorialPrecios companyId={companyId} ficha={ficha} listas={p.listas} />}
      </div>
    );
  }
  if (pestana === 'variantes') {
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <VariantesProducto ficha={ficha} puedeEditar={editaCat} onAgregar={p.onAgregarVariante} onEditar={p.onEditarVariante} />
        <CodigosProducto producto={ficha.producto} puedeEditar={editaCat} onAgregar={p.onNuevoCodigo} onQuitar={p.onQuitarCodigo} />
      </div>
    );
  }
  return (
    <ResumenFicha ficha={ficha} veCostos={veCostos} puedeEditar={editaCat} nombreCategoria={nombreCategoria(p.categorias, ficha.producto.categoriaId)} onVendible={p.onVendible} lotes={p.lotes}
      categoria={<CategoriaFicha categoriaId={ficha.producto.categoriaId} categorias={p.categorias} puedeEditar={editaCat} onCambiar={p.onCategoria} />} />
  );
}

type PreciosProps = Omit<FichaProductoProps, 'acciones' | 'movimientos' | 'lotes'> & { editando: boolean; veCostos: boolean };

// Quien ve costos: la tabla con todas las listas y «Cambiar precio» sin entrar
// a editar. Los demás: los precios por lista, solo lectura.
function Precios({ ficha, listas, editando, veCostos, puedeEditarPrecios, puedeEditarCatalogo, onGuardar, onCostoEstimado, presentaciones }: PreciosProps) {
  const p = ficha.producto;
  if (!veCostos && !puedeEditarPrecios && !puedeEditarCatalogo) {
    return <PreciosProducto producto={p} listas={listas} precios={ficha.precios} puedeEditar={false} onGuardar={onGuardar} />;
  }
  return (
    <CostoProducto ficha={ficha} listas={listas} onCostoEstimado={puedeEditarPrecios ? onCostoEstimado : null}
      onGuardar={puedeEditarPrecios ? onGuardar : null} presentaciones={puedeEditarCatalogo && editando ? presentaciones : null} />
  );
}
