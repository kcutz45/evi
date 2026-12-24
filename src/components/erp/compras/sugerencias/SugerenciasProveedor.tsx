/**
 * SugerenciasProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque plegable «Se te está acabando» dentro del paso
 *            Productos de Nueva compra y Nuevo pedido. Lista hasta 5
 *            sugerencias (con «Ver N más»), botón «Agregar todo» y, en
 *            celular con más de 3 productos, arranca plegado para no
 *            tapar el buscador.
 *
 * POR QUÉ EXISTE: Ronda 18 (Punto 94): muestra las sugerencias del
 *            proveedor elegido justo donde se arma la compra o el pedido,
 *            sin bloquear ni ensuciar el flujo si no hay datos o falla.
 *
 * DEPENDE DE: hooks/useSugerenciasProveedor.ts, lib/cn.ts,
 *             ./FilaSugerenciaProveedor.tsx
 * USADO EN:   components/erp/compras/recepcion/PasosFinRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertCircle, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SugerenciasProveedor as SugerenciasProveedorData } from '@/hooks/useSugerenciasProveedor';
import { cn } from '@/lib/cn';
import { FilaSugerenciaProveedor } from './FilaSugerenciaProveedor';

const MAX_VISIBLES = 5;
const MAX_ABIERTAS_MOVIL = 3;
const MEDIA_MOVIL = '(max-width: 767px)';

interface SugerenciasProveedorProps {
  sugerencias?: SugerenciasProveedorData;
  proveedorNombre?: string;
}

function useEsMovil() {
  // Empieza en false igual en servidor y cliente (sin desajuste al hidratar); el efecto lo corrige.
  const [esMovil, setEsMovil] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(MEDIA_MOVIL);
    const alCambiar = () => setEsMovil(mq.matches);
    alCambiar();
    mq.addEventListener('change', alCambiar);
    return () => mq.removeEventListener('change', alCambiar);
  }, []);
  return esMovil;
}

function BarraPlegada({ total, hayAgotados, onAbrir }: { total: number; hayAgotados: boolean; onAbrir: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={false}
      onClick={onAbrir}
      className="flex min-h-11 w-full items-center justify-between gap-2 rounded-tile bg-light px-3.5 py-2.5 text-left ring-1 ring-line transition-colors hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="inline-flex min-w-0 items-center gap-2">
        <AlertCircle size={16} className={cn('flex-none', hayAgotados ? 'text-gold-dark' : 'text-primary')} aria-hidden />
        <span className="text-sm font-semibold text-dark">
          Se te está acabando · {total} {total === 1 ? 'producto' : 'productos'}
        </span>
      </span>
      <ChevronRight size={16} className="flex-none text-muted" aria-hidden />
    </button>
  );
}

function CabeceraBloque({ proveedorNombre, onPlegar, onAgregarTodo }: {
  proveedorNombre?: string;
  onPlegar: () => void;
  onAgregarTodo: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 border-b border-line px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="button"
        aria-expanded={true}
        onClick={onPlegar}
        className="inline-flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-0"
      >
        <ChevronDown size={16} className="flex-none text-muted" aria-hidden />
        <span className="text-sm font-semibold leading-snug text-dark">
          Se te está acabando{proveedorNombre ? ` · de ${proveedorNombre}` : ''}
        </span>
      </button>
      <button
        type="button"
        onClick={onAgregarTodo}
        className="inline-flex min-h-11 w-full flex-none items-center justify-center gap-1.5 whitespace-nowrap rounded-tile bg-primary-soft px-3 text-xs font-semibold text-primary ring-1 ring-primary/20 transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto lg:h-8 lg:min-h-0"
      >
        <Plus size={14} aria-hidden /> Agregar todo
      </button>
    </div>
  );
}

export function SugerenciasProveedor({ sugerencias, proveedorNombre }: SugerenciasProveedorProps) {
  const esMovil = useEsMovil();
  const [plegadoUsuario, setPlegadoUsuario] = useState<boolean | null>(null);
  const [verTodos, setVerTodos] = useState(false);

  if (!sugerencias || sugerencias.error || sugerencias.items.length === 0) return null;

  const { items } = sugerencias;
  const plegado = plegadoUsuario ?? (esMovil && items.length > MAX_ABIERTAS_MOVIL);
  if (plegado) {
    const hayAgotados = items.some((it) => it.urgencia === 'agotado');
    return <BarraPlegada total={items.length} hayAgotados={hayAgotados} onAbrir={() => setPlegadoUsuario(false)} />;
  }

  const visibles = verTodos ? items : items.slice(0, MAX_VISIBLES);
  const restantes = items.length - MAX_VISIBLES;
  return (
    <section aria-label="Sugerencias de compra" className="overflow-hidden rounded-tile bg-light ring-1 ring-line">
      <CabeceraBloque
        proveedorNombre={proveedorNombre}
        onPlegar={() => setPlegadoUsuario(true)}
        onAgregarTodo={() => sugerencias.agregar(items)}
      />
      <ul className="divide-y divide-line">
        {visibles.map((item) => (
          <FilaSugerenciaProveedor key={item.productoId} item={item} onAgregar={(it) => sugerencias.agregar([it])} />
        ))}
      </ul>
      {restantes > 0 && (
        <button
          type="button"
          onClick={() => setVerTodos((v) => !v)}
          className="flex min-h-11 w-full items-center justify-center border-t border-line text-xs font-semibold text-primary transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-h-0"
        >
          {verTodos ? 'Ver menos' : `Ver ${restantes} más`}
        </button>
      )}
    </section>
  );
}
