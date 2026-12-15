/**
 * TarjetaCategoria.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una categoría con sus subcategorías: renombrar, agregar
 *            subcategoría y archivar o recuperar, todo en el lugar.
 *
 * POR QUÉ EXISTE: Fase 2b. Dos niveles (Bebidas → Gaseosas) alcanzan
 *            para buscar y para reportes sin volverse un laberinto.
 *
 * DEPENDE DE: components/erp/NombreEnLinea.tsx
 * USADO EN:   components/erp/categorias/Categorias.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Archive, ArchiveRestore, CornerDownRight, FolderPlus, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import type { CambioCategoria, Categoria, RamaCategoria } from '@/types/categorias';
import { NombreEnLinea } from '../NombreEnLinea';

type Guardar = (cambio: CambioCategoria) => Promise<boolean>;

interface TarjetaCategoriaProps {
  rama: RamaCategoria;
  enviando: boolean;
  // false = solo consulta: sin lápices ni archivar.
  editable: boolean;
  className?: string;
  onGuardar: Guardar;
}

const BOTON = 'grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-light hover:text-dark disabled:opacity-40 lg:size-10';

type FilaProps = { c: Categoria; sub: boolean; editable: boolean; enviando: boolean; onGuardar: Guardar; onSub?: () => void };

function Acciones({ c, enviando, onSub, onEditar, cambio }: Omit<FilaProps, 'sub' | 'editable' | 'onGuardar'> & {
  onEditar: () => void; cambio: (x: Partial<CambioCategoria>) => void;
}) {
  return (
    <>
      {!c.archivada && <button type="button" onClick={onEditar} aria-label={`Renombrar ${c.nombre}`} className={BOTON}><Pencil size={16} aria-hidden /></button>}
      {onSub && !c.archivada && <button type="button" onClick={onSub} aria-label={`Agregar subcategoría a ${c.nombre}`} className={BOTON}><FolderPlus size={17} aria-hidden /></button>}
      <button type="button" disabled={enviando} onClick={() => cambio({ archivada: !c.archivada })}
        aria-label={c.archivada ? `Recuperar ${c.nombre}` : `Archivar ${c.nombre}`} className={BOTON}>
        {c.archivada ? <ArchiveRestore size={17} aria-hidden /> : <Archive size={17} aria-hidden />}
      </button>
    </>
  );
}

function Fila({ c, sub, editable, enviando, onGuardar, onSub }: FilaProps) {
  const [editando, setEditando] = useState(false);
  const cambio = (x: Partial<CambioCategoria>) => onGuardar({ id: c.id, nombre: c.nombre, padreId: c.padreId, archivada: c.archivada, ...x });
  if (editando) {
    return <NombreEnLinea inicial={c.nombre} etiqueta={`Nuevo nombre de ${c.nombre}`} enviando={enviando}
      onGuardar={(nombre) => cambio({ nombre })} onCerrar={() => setEditando(false)} />;
  }
  return (
    <div className="flex items-center gap-1">
      {sub && <CornerDownRight size={16} className="mr-1 flex-none text-muted-soft" aria-hidden />}
      <p className={`min-w-0 flex-1 truncate ${sub ? 'text-sm font-medium' : 'text-base font-semibold'}`}>{c.nombre}</p>
      {c.archivada && <Badge tone="neutral">Archivada</Badge>}
      {editable && <Acciones c={c} enviando={enviando} onSub={onSub} onEditar={() => setEditando(true)} cambio={(x) => void cambio(x)} />}
    </div>
  );
}

export function TarjetaCategoria({ rama, enviando, editable, className, onGuardar }: TarjetaCategoriaProps) {
  const [agregando, setAgregando] = useState(false);
  const { categoria, hijas } = rama;
  return (
    <li className={`flex flex-col gap-1 rounded-card bg-surface p-3 ring-1 ring-line md:p-4 ${className ?? ''}`}>
      <Fila c={categoria} sub={false} editable={editable} enviando={enviando} onGuardar={onGuardar} onSub={() => setAgregando(true)} />
      {hijas.length > 0 && (
        <ul className="flex flex-col border-t border-line pt-1">
          {hijas.map((h) => <li key={h.id}><Fila c={h} sub editable={editable} enviando={enviando} onGuardar={onGuardar} /></li>)}
        </ul>
      )}
      {agregando && editable && (
        <NombreEnLinea etiqueta={`Subcategoría de ${categoria.nombre}`} placeholder="Nombre de la subcategoría" enviando={enviando}
          onGuardar={(nombre) => onGuardar({ nombre, padreId: categoria.id })} onCerrar={() => setAgregando(false)} />
      )}
    </li>
  );
}
