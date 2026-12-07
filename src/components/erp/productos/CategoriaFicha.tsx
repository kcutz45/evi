/**
 * CategoriaFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La categoría del producto en su ficha. Con permiso de
 *            catálogo se cambia ahí mismo; se guarda al elegir.
 *
 * POR QUÉ EXISTE: Fase 2b. Los productos creados antes de tener
 *            categorías se ordenan sin volver a crearlos.
 *
 * DEPENDE DE: lib/categorias.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { FolderTree, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { nombreCategoria } from '@/lib/categorias';
import { RUTA_CATEGORIAS } from '@/lib/routes';
import type { Categoria } from '@/types/categorias';
import { SelectorCategoria } from '../SelectorCategoria';

interface CategoriaFichaProps {
  categoriaId: string | null;
  categorias: Categoria[];
  puedeEditar: boolean;
  onCambiar: (categoriaId: string | null) => Promise<void>;
}

export function CategoriaFicha({ categoriaId, categorias, puedeEditar, onCambiar }: CategoriaFichaProps) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const nombre = nombreCategoria(categorias, categoriaId);
  if (!puedeEditar) {
    return <p className="flex items-center gap-2 text-sm font-medium text-muted"><FolderTree size={16} aria-hidden /> {nombre ?? 'Sin categoría'}</p>;
  }
  const cambiar = async (valor: string) => {
    setEnviando(true);
    setError(undefined);
    try {
      await onCambiar(valor || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar.');
    } finally {
      setEnviando(false);
    }
  };
  return (
    <div className="flex flex-col gap-1.5 lg:max-w-2xl">
      <SelectorCategoria modo="campo" vacio="Sin categoría" categorias={categorias} value={categoriaId ?? ''} disabled={enviando}
        error={error} onChange={(v) => void cambiar(v)} />
      <p className="flex items-center gap-2 text-xs font-medium text-muted-soft">
        {enviando && <Loader2 size={14} className="animate-spin" aria-hidden />}
        {enviando ? 'Guardando…' : <Link href={RUTA_CATEGORIAS} className="hover:text-dark">Ordenar categorías</Link>}
      </p>
    </div>
  );
}
