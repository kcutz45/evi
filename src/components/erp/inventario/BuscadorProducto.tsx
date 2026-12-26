/**
 * BuscadorProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campo para buscar (o escanear) un producto y agregarlo a
 *            un formulario de inventario. Enter agrega el primero.
 *
 * POR QUÉ EXISTE: El inventario inicial, los ajustes y las compras
 *            arman listas de productos; con lector, escanear + Enter
 *            agrega sin tocar el mouse.
 *
 * DEPENDE DE: lib/catalogo.ts (filtrarProductos)
 * USADO EN:   components/erp/inventario/InventarioInicial.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Search } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useCallback, useId, useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { useEleccionConFlechas } from '@/hooks/useEleccionConFlechas';
import { cn } from '@/lib/cn';
import { filtrarProductos } from '@/lib/catalogo';
import { MAX_RESULTADOS_BUSCADOR } from '@/lib/constants';
import type { Producto } from '@/types/catalogo';

interface BuscadorProductoProps {
  productos: Producto[];
  // presentacionId: la del código escaneado, si el texto es un código.
  onElegir: (p: Producto, presentacionId?: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

function ListaEncontrados({ id, encontrados, actual, idDe, onElegir }: {
  id: string; encontrados: Producto[]; actual: Producto | undefined; idDe: (p: Producto) => string; onElegir: (p: Producto) => void;
}) {
  return (
    <ul id={id} role="listbox" aria-label="Productos encontrados" className="absolute inset-x-0 top-full z-20 mt-1 flex max-h-80 flex-col overflow-auto rounded-card bg-surface p-1.5 shadow-float ring-1 ring-line">
      {encontrados.length === 0 && <li className="px-3 py-2 text-sm font-medium text-muted">Nada coincide.</li>}
      {encontrados.map((p) => (
        <li key={p.id} id={idDe(p)} role="option" aria-selected={p === actual}>
          <button type="button" tabIndex={-1} onClick={() => onElegir(p)}
            className={cn('flex min-h-11 w-full items-center justify-between gap-2 rounded-tile px-3 py-2.5 text-left text-sm font-medium hover:bg-light focus-visible:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-0', p === actual && 'bg-light')}>
            <span className="truncate">{p.nombre}</span>
            <Plus size={16} className="flex-none text-muted" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function BuscadorProducto({ productos, onElegir, placeholder = 'Busque o escanee un producto para agregarlo', autoFocus }: BuscadorProductoProps) {
  const [texto, setTexto] = useState('');
  const encontrados = useMemo(() => (texto.trim()
    ? filtrarProductos(productos, { texto, tipo: 'todos', archivados: false, categoria: '' }).slice(0, MAX_RESULTADOS_BUSCADOR)
    : []), [productos, texto]);

  const elegir = (p: Producto) => {
    const codigo = texto.trim();
    onElegir(p, p.presentaciones.find((x) => x.codigos.includes(codigo))?.id);
    setTexto('');
  };
  // ↑ ↓ eligen, Enter agrega el elegido (el primero si no se movió: así sigue andando el lector
  // de código, que escribe y manda Enter) y Esc cierra la lista.
  const idLista = useId();
  const idDe = useCallback((p: Producto) => `${idLista}-${p.id}`, [idLista]);
  const { actual, alTeclear } = useEleccionConFlechas({ lista: encontrados, clave: texto, idDe, onAbrir: elegir });
  const teclear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && texto) { e.preventDefault(); e.stopPropagation(); setTexto(''); return; }
    alTeclear(e);
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (actual) elegir(actual);
  };

  return (
    <form onSubmit={enviar} className="relative">
      <Input icon={<Search size={18} aria-hidden />} placeholder={placeholder} autoFocus={autoFocus} value={texto}
        onChange={(e) => setTexto(e.target.value)} onKeyDown={teclear} aria-label="Agregar producto" autoComplete="off"
        role="combobox" aria-expanded={encontrados.length > 0} aria-controls={idLista} aria-activedescendant={actual ? idDe(actual) : undefined} />
      {texto.trim() && <ListaEncontrados id={idLista} encontrados={encontrados} actual={actual} idDe={idDe} onElegir={elegir} />}
    </form>
  );
}
