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
import { type FormEvent, useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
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

export function BuscadorProducto({ productos, onElegir, placeholder = 'Buscá o escaneá un producto para agregarlo', autoFocus }: BuscadorProductoProps) {
  const [texto, setTexto] = useState('');
  const encontrados = useMemo(() => (texto.trim()
    ? filtrarProductos(productos, { texto, tipo: 'todos', archivados: false, categoria: '' }).slice(0, MAX_RESULTADOS_BUSCADOR)
    : []), [productos, texto]);

  const elegir = (p: Producto) => {
    const codigo = texto.trim();
    onElegir(p, p.presentaciones.find((x) => x.codigos.includes(codigo))?.id);
    setTexto('');
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (encontrados[0]) elegir(encontrados[0]);
  };

  return (
    <form onSubmit={enviar} className="relative">
      <Input icon={<Search size={18} aria-hidden />} placeholder={placeholder} autoFocus={autoFocus} value={texto}
        onChange={(e) => setTexto(e.target.value)} aria-label="Agregar producto" autoComplete="off" />
      {texto.trim() && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 flex max-h-80 flex-col overflow-auto rounded-card bg-surface p-1.5 shadow-float ring-1 ring-line">
          {encontrados.length === 0 && <li className="px-3 py-2 text-sm font-medium text-muted">Nada coincide.</li>}
          {encontrados.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => elegir(p)}
                className="flex w-full items-center justify-between gap-2 rounded-tile px-3 py-2.5 text-left text-sm font-medium hover:bg-light focus:bg-light focus:outline-none">
                <span className="truncate">{p.nombre}</span>
                <Plus size={16} className="flex-none text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
