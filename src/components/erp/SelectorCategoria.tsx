/**
 * SelectorCategoria.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir categoría en dos pasos: primero "Bebidas" y, si
 *            tiene subcategorías, después "Gaseosas". Devuelve un solo
 *            id: el de la subcategoría o, si no se eligió, el de la
 *            categoría ('' = ninguna).
 *
 * POR QUÉ EXISTE: Una lista larga con "Bebidas › Gaseosas" mezclado
 *            cuesta leerla. Así cada lista es corta y el segundo paso
 *            solo aparece cuando hace falta.
 *
 * DEPENDE DE: lib/categorias.ts
 * USADO EN:   components/erp/productos/FiltrosProductos.tsx,
 *             components/erp/productos/PasoQueEs.tsx,
 *             components/erp/productos/CategoriaFicha.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CampoSelect } from '@/components/ui/CampoSelect';
import { cn } from '@/lib/cn';
import { hijasActivas, partirCategoria, raicesActivas } from '@/lib/categorias';
import type { Categoria } from '@/types/categorias';

interface SelectorCategoriaProps {
  categorias: Categoria[];
  value: string;
  onChange: (id: string) => void;
  // "filtro": selects compactos sin etiqueta; "campo": con etiqueta y ayuda.
  modo: 'filtro' | 'campo';
  // Texto de la opción vacía de la categoría ("Todas", "Sin categoría").
  vacio: string;
  disabled?: boolean;
  error?: string;
  hint?: string;
}

const COMPACTO = 'min-h-11 w-full rounded-tile bg-surface px-3.5 py-3 text-base lg:text-sm font-normal text-dark ring-1 ring-line outline-none focus:ring-2 focus:ring-fuerte disabled:opacity-60 lg:min-h-0 lg:py-2.5';

function Compacto({ etiqueta, value, opciones, disabled, onChange }: {
  etiqueta: string; value: string; opciones: { valor: string; texto: string }[]; disabled?: boolean; onChange: (v: string) => void;
}) {
  return (
    <select aria-label={etiqueta} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={COMPACTO}>
      {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
    </select>
  );
}

export function SelectorCategoria({ categorias, value, onChange, modo, vacio, disabled, error, hint }: SelectorCategoriaProps) {
  const { raiz, sub } = partirCategoria(categorias, value || null);
  const raices = [{ valor: '', texto: vacio }, ...raicesActivas(categorias).map((c) => ({ valor: c.id, texto: c.nombre }))];
  const hijas = raiz ? hijasActivas(categorias, raiz) : [];
  const padre = categorias.find((c) => c.id === raiz)?.nombre ?? '';
  const subs = [{ valor: '', texto: modo === 'filtro' ? `Todo ${padre}` : `Solo ${padre}` }, ...hijas.map((c) => ({ valor: c.id, texto: c.nombre }))];
  // Al cambiar la categoría se olvida la subcategoría anterior.
  const elegirRaiz = (v: string) => onChange(v);
  const elegirSub = (v: string) => onChange(v || raiz);

  if (modo === 'filtro') {
    return (
      <div className={cn('grid min-w-0 gap-2', hijas.length > 0 && 'grid-cols-2')}>
        <Compacto etiqueta="Filtrar por categoría" value={raiz} opciones={raices} disabled={disabled} onChange={elegirRaiz} />
        {hijas.length > 0 && <Compacto etiqueta="Filtrar por subcategoría" value={sub} opciones={subs} disabled={disabled} onChange={elegirSub} />}
      </div>
    );
  }
  return (
    <div className={cn('grid grid-cols-1 gap-3', hijas.length > 0 && 'sm:grid-cols-2')}>
      <CampoSelect label="Categoría" value={raiz} opciones={raices} disabled={disabled} error={error} hint={hijas.length ? undefined : hint} onChange={elegirRaiz} />
      {hijas.length > 0 && <CampoSelect label="Subcategoría" value={sub} opciones={subs} disabled={disabled} hint={hint} onChange={elegirSub} />}
    </div>
  );
}
