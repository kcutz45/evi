/**
 * FichaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha de un producto: encabezado (nombre, tipo, SKU),
 *            pestañas, cifras rápidas y sus precios por lista y escala.
 *            En otra pestaña (Movimientos, Lotes) pinta esa en vez del resumen.
 *
 * POR QUÉ EXISTE: Fase 2b. Desde la lista de productos se entra aquí a
 *            revisar o cambiar precios sin volver a crear el producto.
 *
 * DEPENDE DE: components/erp/precios/PreciosProducto.tsx,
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
import { cifrasConCosto } from '@/lib/fichaCosto';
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
  pestanas: ReactNode;
  // null = pestaña Resumen; si no, lo que va en lugar del resumen.
  otraVista: ReactNode | null;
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

export function FichaProducto({ ficha, listas, puedeEditarPrecios, onGuardar, acciones, pestanas, otraVista, ...cat }: FichaProductoProps) {
  // Se abre en modo consulta: los cambios piden tocar "Editar" primero.
  const [editando, setEditando] = useState(false);
  const puede = puedeEditarPrecios || cat.puedeEditarCatalogo;
  return (
    <div className="flex flex-col gap-6">
      <Encabezado ficha={ficha}>
        <div className="flex flex-wrap gap-2">
          {acciones}
          {puede && !otraVista && <BotonEditar editando={editando} onCambiar={setEditando} />}
        </div>
      </Encabezado>
      {pestanas}
      {otraVista ?? <Resumen ficha={ficha} listas={listas} puedeEditarPrecios={puedeEditarPrecios} onGuardar={onGuardar} editando={editando} onEditando={setEditando} cat={cat} />}
    </div>
  );
}

type Resto = Omit<FichaProductoProps, 'ficha' | 'listas' | 'puedeEditarPrecios' | 'onGuardar' | 'acciones' | 'pestanas' | 'otraVista'>;
interface ResumenProps extends Pick<FichaProductoProps, 'ficha' | 'listas' | 'puedeEditarPrecios' | 'onGuardar'> {
  editando: boolean;
  onEditando: (v: boolean) => void;
  cat: Resto;
}

function Resumen({ ficha, listas, puedeEditarPrecios, onGuardar, editando, onEditando: setEditando, cat }: ResumenProps) {
  const p = ficha.producto;
  const puede = puedeEditarPrecios || cat.puedeEditarCatalogo;
  return (
    <>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="este producto" />
      <CategoriaFicha categoriaId={p.categoriaId} categorias={cat.categorias} puedeEditar={cat.puedeEditarCatalogo && editando} onCambiar={cat.onCategoria} />
      <FranjaNumeros cifras={puede ? cifrasConCosto(ficha) : cifrasDeProducto(ficha)} etiqueta="Cifras del producto" />
      {puede && <CostoProducto ficha={ficha} onCostoEstimado={puedeEditarPrecios ? cat.onCostoEstimado : null} />}
      <PreciosProducto producto={p} listas={listas} precios={ficha.precios} puedeEditar={puedeEditarPrecios && editando} onGuardar={onGuardar} />
      <VariantesProducto ficha={ficha} puedeEditar={cat.puedeEditarCatalogo && editando} onAgregar={cat.onAgregarVariante} onEditar={cat.onEditarVariante} />
      <CodigosProducto producto={p} puedeEditar={cat.puedeEditarCatalogo && editando} onAgregar={cat.onNuevoCodigo} onQuitar={cat.onQuitarCodigo} />
    </>
  );
}
