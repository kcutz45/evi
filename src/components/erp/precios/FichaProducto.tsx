/**
 * FichaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha de un producto: encabezado (nombre, tipo, SKU),
 *            cifras rápidas y sus precios por lista y escala.
 *
 * POR QUÉ EXISTE: Fase 2b. Desde la lista de productos se entra aquí a
 *            revisar o cambiar precios sin volver a crear el producto.
 *
 * DEPENDE DE: components/erp/precios/PreciosProducto.tsx,
 *             components/erp/productos/CategoriaFicha.tsx,
 *             components/erp/productos/CodigosProducto.tsx,
 *             components/erp/productos/CostoProducto.tsx,
 *             components/erp/productos/SaboresProducto.tsx
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import { NOMBRE_TIPO } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import type { Escala, FichaProducto as Ficha, ListaPrecios } from '@/types/precios';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { CategoriaFicha } from '../productos/CategoriaFicha';
import { CodigosProducto } from '../productos/CodigosProducto';
import { CostoProducto } from '../productos/CostoProducto';
import { SaboresProducto } from '../productos/SaboresProducto';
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
  onSabores: (texto: string) => Promise<void>;
}

function Cifra({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-card bg-surface p-4 ring-1 ring-line">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <p className="text-xl font-semibold">{valor}</p>
    </div>
  );
}

function Encabezado({ ficha, children }: { ficha: Ficha; children: ReactNode }) {
  const p = ficha.producto;
  return (
    <header className="flex flex-col gap-2">
      <Link href={RUTA_PRODUCTOS} className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-tile px-2 text-sm font-medium text-muted hover:bg-track hover:text-dark md:min-h-9">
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

export function FichaProducto({ ficha, listas, puedeEditarPrecios, onGuardar, ...cat }: FichaProductoProps) {
  const p = ficha.producto;
  const conPrecio = p.presentaciones.filter((x) => x.precio !== null);
  const escalas = ficha.precios.filter((x) => x.min_qty > 1).length;
  // Se abre en modo consulta: los cambios piden tocar "Editar" primero.
  const [editando, setEditando] = useState(false);
  const puede = puedeEditarPrecios || cat.puedeEditarCatalogo;
  return (
    <div className="flex flex-col gap-6">
      <Encabezado ficha={ficha}>{puede && <BotonEditar editando={editando} onCambiar={setEditando} />}</Encabezado>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="este producto" />
      <CategoriaFicha categoriaId={p.categoriaId} categorias={cat.categorias} puedeEditar={cat.puedeEditarCatalogo && editando} onCambiar={cat.onCategoria} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Cifra titulo="Presentaciones" valor={String(p.presentaciones.length)} />
        <Cifra titulo="Con precio" valor={`${conPrecio.length} de ${p.presentaciones.length}`} />
        <Cifra titulo="Desde" valor={conPrecio.length ? formatCurrency(Math.min(...conPrecio.map((x) => x.precio ?? 0))) : '—'} />
        <Cifra titulo="Escalas" valor={String(escalas)} />
      </div>
      {puede && <CostoProducto ficha={ficha} />}
      <PreciosProducto producto={p} listas={listas} precios={ficha.precios} puedeEditar={puedeEditarPrecios && editando} onGuardar={onGuardar} />
      <SaboresProducto producto={p} puedeEditar={cat.puedeEditarCatalogo && editando} onAgregar={cat.onSabores} />
      <CodigosProducto producto={p} puedeEditar={cat.puedeEditarCatalogo && editando} onAgregar={cat.onNuevoCodigo} onQuitar={cat.onQuitarCodigo} />
    </div>
  );
}
