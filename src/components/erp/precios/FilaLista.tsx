/**
 * FilaLista.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una lista de precios en la pantalla de listas: nombre,
 *            renombrar en el mismo lugar y archivar o recuperar.
 *
 * POR QUÉ EXISTE: Fase 2b. La lista principal no se archiva (la
 *            base lo impide igual: LISTA_PRINCIPAL).
 *
 * USADO EN:   components/erp/precios/ListasPrecios.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Archive, ArchiveRestore, Check, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import type { ListaPrecios } from '@/types/precios';

interface FilaListaProps {
  lista: ListaPrecios;
  enviando: boolean;
  // false = solo consulta.
  editable: boolean;
  className?: string;
  onGuardar: (cambio: { nombre: string; archivada: boolean }) => Promise<boolean>;
}

const BOTON = 'grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-light hover:text-dark disabled:opacity-40 lg:size-10';

function Renombrar({ lista, enviando, onGuardar, onCerrar }: Omit<FilaListaProps, 'className'> & { onCerrar: () => void }) {
  const [nombre, setNombre] = useState(lista.nombre);
  const guardar = async () => {
    if (await onGuardar({ nombre, archivada: lista.archivada })) onCerrar();
  };
  return (
    <form className="flex flex-1 items-start gap-2" onSubmit={(e) => { e.preventDefault(); void guardar(); }}>
      <div className="flex-1"><Input aria-label="Nombre de la lista" value={nombre} maxLength={60} autoFocus onChange={(e) => setNombre(e.target.value)} /></div>
      <button type="submit" disabled={enviando} aria-label="Guardar nombre" className={BOTON}><Check size={18} aria-hidden /></button>
      <button type="button" onClick={onCerrar} aria-label="Cancelar" className={BOTON}><X size={18} aria-hidden /></button>
    </form>
  );
}

export function FilaLista({ lista, enviando, editable, className, onGuardar }: FilaListaProps) {
  const [editando, setEditando] = useState(false);
  return (
    <li className={`flex items-center gap-3 rounded-card bg-surface p-4 ring-1 ring-line ${className ?? ''}`}>
      {editando ? (
        <Renombrar lista={lista} editable={editable} enviando={enviando} onGuardar={onGuardar} onCerrar={() => setEditando(false)} />
      ) : (
        <>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <p className="truncate font-semibold">{lista.nombre}</p>
            {lista.principal && <Badge tone="mint">Principal</Badge>}
            {lista.archivada && <Badge tone="neutral">Archivada</Badge>}
          </div>
          {editable && (
            <button type="button" onClick={() => setEditando(true)} aria-label={`Renombrar ${lista.nombre}`} className={BOTON}>
              <Pencil size={17} aria-hidden />
            </button>
          )}
          {editable && !lista.principal && (
            <button type="button" disabled={enviando} onClick={() => void onGuardar({ nombre: lista.nombre, archivada: !lista.archivada })}
              aria-label={lista.archivada ? `Recuperar ${lista.nombre}` : `Archivar ${lista.nombre}`} className={BOTON}>
              {lista.archivada ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
            </button>
          )}
        </>
      )}
    </li>
  );
}
