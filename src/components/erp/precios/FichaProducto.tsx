/**
 * FichaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha única de un producto: encabezado con Ajuste /
 *            Merma / Traslado y Editar; el panel de cifras; precios de
 *            todas las listas; a la derecha categoría, variantes, códigos
 *            y lotes; abajo, a todo el ancho, los movimientos recientes.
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
import { type ReactNode, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { cifrasDeProducto } from '@/lib/cifrasDetalle';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import { NOMBRE_TIPO } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import type { Escala, FichaProducto as Ficha, ListaPrecios } from '@/types/precios';
import { FranjaNumeros } from '../FranjaNumeros';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { CategoriaFicha } from '../productos/CategoriaFicha';
import { CodigosProducto } from '../productos/CodigosProducto';
import { CostoProducto } from '../productos/CostoProducto';
import { VariantesProducto } from '../productos/variantes/VariantesProducto';
import { PreciosProducto } from './PreciosProducto';

interface FichaProductoProps {
  ficha: Ficha;
  listas: ListaPrecios[];
  categorias: Categoria[];
  puedeEditarPrecios: boolean;
  puedeEditarCatalogo: boolean;
  onCategoria: (categoriaId: string | null) => Promise<void>;
  onGuardar: (clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>;
  onNuevoCodigo: (presentacionId: string, codigo: string | null) => Promise<void>;
  onQuitarCodigo: (barcodeId: string) => Promise<void>;
  // null = no maneja precios: no escribe el costo estimado.
  onCostoEstimado: ((costo: number) => Promise<void>) | null;
  onAgregarVariante: () => void;
  onEditarVariante: (varianteId: string) => void;
  // Ajuste / Merma / Traslado, junto a «Editar».
  acciones: ReactNode;
  // Cifras y ganancias (solo quien ve costos); null = las cifras simples.
  panel: ReactNode | null;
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

export function FichaProducto({ ficha, acciones, panel, movimientos, lotes, ...resto }: FichaProductoProps) {
  // Se abre en modo consulta: los cambios piden tocar "Editar" primero.
  const [editando, setEditando] = useState(false);
  const puede = resto.puedeEditarPrecios || resto.puedeEditarCatalogo;
  const editaCat = resto.puedeEditarCatalogo && editando;
  const p = ficha.producto;
  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <Encabezado ficha={ficha}>
        <div className="flex flex-wrap gap-2">
          {acciones}
          {puede && <BotonEditar editando={editando} onCambiar={setEditando} />}
        </div>
      </Encabezado>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="este producto" />
      {panel ?? <FranjaNumeros cifras={cifrasDeProducto(ficha)} etiqueta="Cifras del producto" />}
      <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <Precios ficha={ficha} editando={editando} {...resto} />
        </div>
        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <CategoriaFicha categoriaId={p.categoriaId} categorias={resto.categorias} puedeEditar={editaCat} onCambiar={resto.onCategoria} />
          <VariantesProducto ficha={ficha} puedeEditar={editaCat} onAgregar={resto.onAgregarVariante} onEditar={resto.onEditarVariante} />
          <CodigosProducto producto={p} puedeEditar={editaCat} onAgregar={resto.onNuevoCodigo} onQuitar={resto.onQuitarCodigo} />
          {lotes}
        </div>
      </div>
      {movimientos}
    </div>
  );
}

type PreciosProps = Omit<FichaProductoProps, 'acciones' | 'panel' | 'movimientos' | 'lotes'> & { editando: boolean };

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
