/**
 * useSugerenciasProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mientras se escribe el nombre, elige la categoría y la marca
 *            que le corresponden y ofrece las que faltan.
 *
 * POR QUÉ EXISTE: El alta debe llenarse sola en lo posible, sin cambiar
 *            nunca lo que la persona ya eligió a mano.
 *
 * DEPENDE DE: lib/sugerirProducto.ts, hooks/useCategorias.ts
 * USADO EN:   app/(erp)/productos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { sugeridasFaltantes } from '@/lib/categorias';
import { codigosSugeridos, sugerirProducto } from '@/lib/sugerirProducto';
import type { Rubro } from '@/types/erp';
import type { useCategorias } from './useCategorias';
import type { useNuevoProducto } from './useNuevoProducto';

type Asistente = ReturnType<typeof useNuevoProducto>;
type Llenable = 'categoria' | 'marca';

// Si el nombre no se reconoce, pocas opciones: una lista larga no ayuda a elegir.
const MAX_SIN_RECONOCER = 3;

export interface SugerenciasProducto {
  categorias: string[];
  marcas: string[];
  codigos: string[];
  enviando: boolean;
  error: string | null;
  onCategoria: (nombre: string) => void;
}

export function useSugerenciasProducto(rubro: Rubro, categorias: ReturnType<typeof useCategorias>, asistente: Asistente) {
  const { forma } = asistente;
  const [error, setError] = useState<string | null>(null);
  // Lo que puso la app en cada campo; lo escrito a mano ya no se toca.
  const puesto = useRef<Record<Llenable, string>>({ categoria: '', marca: '' });
  const aMano = useRef<Record<Llenable, boolean>>({ categoria: false, marca: false });

  const llenar = (campo: Llenable, valor: string) => {
    if (aMano.current[campo] || forma[campo] !== puesto.current[campo]) return;
    puesto.current[campo] = valor;
    if (forma[campo] !== valor) asistente.cambiar(campo, valor);
  };
  const cambiar: Asistente['cambiar'] = (campo, valor) => {
    asistente.cambiar(campo, valor);
    if (campo === 'categoria' || campo === 'marca') aMano.current[campo] = true;
    if (campo !== 'nombre') return;
    const s = sugerirProducto(valor, rubro, categorias.data);
    llenar('categoria', s.categoriaId ?? '');
    llenar('marca', s.marca);
  };
  const crearCategoria = async (nombre: string) => {
    setError(null);
    try {
      const id = await categorias.guardar({ nombre });
      if (id) cambiar('categoria', id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible crear la categoría.');
    }
  };

  const s = sugerirProducto(forma.nombre, rubro, categorias.data);
  const faltantes = categorias.isLoading || categorias.error ? [] : sugeridasFaltantes(rubro, categorias.data);
  const sugerencias: SugerenciasProducto = {
    categorias: s.categoriaNueva ? [s.categoriaNueva] : s.categoriaId ? [] : faltantes.slice(0, MAX_SIN_RECONOCER),
    marcas: s.marcas, codigos: codigosSugeridos(forma.nombre, forma.marca),
    enviando: categorias.enviando, error, onCategoria: (n) => void crearCategoria(n),
  };
  return { cambiar, sugerencias };
}
