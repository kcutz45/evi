/**
 * Etiquetas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de etiquetas: a la izquierda se eligen los
 *            productos, a la derecha la cola con la vista previa.
 *
 * POR QUÉ EXISTE: Fase 2b (§4.17 del estudio). En celular va una
 *            columna (primero la cola); en PC, dos columnas.
 *
 * DEPENDE DE: ElegirProductos, ColaEtiquetas, ZonaImpresion
 * USADO EN:   app/(erp)/productos/etiquetas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { ItemEtiqueta } from '@/types/etiquetas';
import { EsqueletoLista } from '../EsqueletoLista';
import { ColaEtiquetas, type ColaEtiquetasProps } from './ColaEtiquetas';
import { ElegirProductos } from './ElegirProductos';
import { ZonaImpresion } from './ZonaImpresion';

interface EtiquetasProps extends ColaEtiquetasProps {
  productos: Producto[];
  isLoading: boolean;
  onAgregar: (items: ItemEtiqueta[]) => void;
  onGenerar: (presentacionId: string) => void;
  onVaciar: () => void;
}

export function Etiquetas({ productos, isLoading, onAgregar, onGenerar, onVaciar, ...cola }: EtiquetasProps) {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={RUTA_PRODUCTOS} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-dark">
          <ArrowLeft size={16} aria-hidden /> Productos
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted">Código de barras Code 128</p>
            <h1 className="text-2xl font-semibold tracking-tight">Etiquetas</h1>
          </div>
          {cola.cola.length > 0 && (
            <button type="button" onClick={onVaciar} className="h-10 rounded-tile px-3 text-sm font-semibold text-muted hover:bg-line hover:text-dark">
              Vaciar cola
            </button>
          )}
        </div>
      </header>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="order-2 lg:order-1">
          {isLoading ? <EsqueletoLista /> : <ElegirProductos productos={productos} enviando={cola.enviando} onAgregar={onAgregar} onGenerar={onGenerar} />}
        </div>
        <div className="order-1 lg:sticky lg:top-6 lg:order-2 lg:self-start"><ColaEtiquetas {...cola} /></div>
      </div>
      <ZonaImpresion cola={cola.cola} formato={cola.formato} conPrecio={cola.conPrecio} />
    </div>
  );
}
