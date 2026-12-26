/**
 * FichaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha única de un producto, por pestañas: Resumen,
 *            Precios, Estadísticas, Compras, Movimientos y Variantes y
 *            códigos. Al editar cambia el color y quedan solo las editables.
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
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import { NOMBRE_TIPO } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import type { Escala, FichaProducto as Ficha, ListaPrecios } from '@/types/precios';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { CategoriaFicha } from '../productos/CategoriaFicha';
import { CodigosProducto } from '../productos/CodigosProducto';
import { CostoProducto } from '../productos/CostoProducto';
import { ComprasFicha } from '../productos/ficha/ComprasFicha';
import { EstadisticasFicha } from '../productos/ficha/EstadisticasFicha';
import { HistorialPrecios } from '../productos/ficha/HistorialPrecios';
import { ID_PANEL_FICHA, idTabFicha } from '../ficha/Pestanas';
import { PestanasFicha, type PestanaFicha } from '../productos/ficha/PestanasFicha';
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

function Encabezado({ ficha, children }: { ficha: Ficha; children: ReactNode }) {
  const p = ficha.producto;
  return (
    <header className="flex flex-col gap-2">
      <Link href={RUTA_PRODUCTOS} className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-tile px-2 text-sm font-medium text-muted hover:bg-track hover:text-dark lg:min-h-9">
        <ArrowLeft size={16} aria-hidden /> Productos
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{p.nombre}</h1>
          {p.archivado && <Badge tone="neutral">Archivado</Badge>}
          {!p.archivado && p.presentaciones.every((x) => !x.vendible) && <Badge tone="gold">No disponible</Badge>}
          {p.receta && <Badge tone="primary">Receta</Badge>}
        </div>
        {children}
      </div>
      <p className="text-sm font-normal text-muted">
        {NOMBRE_TIPO[p.tipo]} · {p.sku}{p.marca ? ` · ${p.marca}` : ''}
      </p>
    </header>
  );
}

// Lo que se puede cambiar: al editar se ocultan las pestañas de solo consulta.
const EDITABLES: PestanaFicha[] = ['resumen', 'precios', 'variantes'];

function pestanasDe(veCostos: boolean, editando: boolean): PestanaFicha[] {
  if (editando) return EDITABLES;
  return veCostos ? ['resumen', 'precios', 'estadisticas', 'compras', 'movimientos', 'variantes'] : ['resumen', 'precios', 'movimientos', 'variantes'];
}

export function FichaProducto(props: FichaProductoProps) {
  const { ficha, acciones, ...resto } = props;
  // Se abre en modo consulta: los cambios piden tocar "Editar" primero.
  const [editando, setEditando] = useState(false);
  const [elegida, setElegida] = useState<PestanaFicha>('resumen');
  // Desde Inventario se llega directo a los movimientos (rutaKardex).
  useEffect(() => { if (window.location.hash === '#movimientos') setElegida('movimientos'); }, []);
  const puede = resto.puedeEditarPrecios || resto.puedeEditarCatalogo;
  const pestanas = pestanasDe(puede, editando);
  const activa = pestanas.includes(elegida) ? elegida : 'resumen';
  return (
    <div className={cn('flex flex-col gap-4 lg:gap-5', editando && 'rounded-card bg-gold-soft/50 p-3 ring-2 ring-gold md:p-5')}>
      <Encabezado ficha={ficha}>
        <div className="flex flex-wrap gap-2">
          {!editando && acciones}
          {puede && <BotonEditar editando={editando} onCambiar={setEditando} />}
        </div>
      </Encabezado>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="este producto" />
      <PestanasFicha pestanas={pestanas} activa={activa} onElegir={setElegida} />
      <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)}>
        <Contenido {...props} pestana={activa} editando={editando} veCostos={puede} />
      </div>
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
        <Precios {...p} editando={editando} />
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
    <ResumenFicha ficha={ficha} veCostos={veCostos} puedeEditar={p.puedeEditarCatalogo} onVendible={p.onVendible} lotes={p.lotes}
      categoria={<CategoriaFicha categoriaId={ficha.producto.categoriaId} categorias={p.categorias} puedeEditar={editaCat} onCambiar={p.onCategoria} />} />
  );
}

type PreciosProps = Omit<FichaProductoProps, 'acciones' | 'movimientos' | 'lotes'> & { editando: boolean };

// Quien ve costos: la tabla con todas las listas; en modo edición cada
// precio se cambia ahí mismo. Los demás: los precios por lista, solo lectura.
function Precios({ ficha, listas, editando, puedeEditarPrecios, puedeEditarCatalogo, onGuardar, onCostoEstimado }: PreciosProps) {
  const p = ficha.producto;
  if (!puedeEditarPrecios && !puedeEditarCatalogo) {
    return <PreciosProducto producto={p} listas={listas} precios={ficha.precios} puedeEditar={false} onGuardar={onGuardar} />;
  }
  return (
    <CostoProducto ficha={ficha} listas={listas} onCostoEstimado={puedeEditarPrecios ? onCostoEstimado : null}
      onGuardar={puedeEditarPrecios && editando ? onGuardar : null} />
  );
}
