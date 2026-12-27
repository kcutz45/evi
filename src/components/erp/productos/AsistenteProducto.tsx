/**
 * AsistenteProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: "Nuevo producto" completo: riel de pasos a la izquierda
 *            (arriba en el celular), un paso a la vez a la derecha y la
 *            barra de acciones fija abajo.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md (Transom). Cada paso entra
 *            deslizándose; al crear, vuelve a la lista con el producto
 *            resaltado.
 *
 * DEPENDE DE: hooks/useNuevoProducto.ts (vía props), lib/productoSchema.ts
 * USADO EN:   app/(erp)/productos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { useNuevoProducto } from '@/hooks/useNuevoProducto';
import type { SugerenciasProducto } from '@/hooks/useSugerenciasProducto';
import { nombreUnidad } from '@/lib/catalogo';
import { nombreCategoria } from '@/lib/categorias';
import { aNuevoProducto, costoEstimadoDe } from '@/lib/productoSchema';
import type { VistaPreviaProducto } from '@/lib/formatoDatos';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import type { UnitRow } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import { BarraAccionesPaso } from '../BarraAccionesPaso';
import { ENTRA_PASO } from '../movimiento';
import { RielPasos } from '../RielPasos';
import { PasoPrecios } from './PasoPrecios';
import { PasoPresentaciones } from './PasoPresentaciones';
import { PasoQueEs } from './PasoQueEs';
import { PasoRevisar } from './PasoRevisar';
import { PASOS_PRODUCTO } from './pasosProducto';

type Asistente = ReturnType<typeof useNuevoProducto>;

interface AsistenteProductoProps {
  asistente: Asistente;
  unidades: UnitRow[];
  categorias: Categoria[];
  sugeridas: SugerenciasProducto;
  // Cómo quedarán guardados el nombre, la marca y el código.
  vista: VistaPreviaProducto;
  conPrecios: boolean;
  onCreado: (id: string) => void;
  // «Guardar y crear otro»: el asistente vuelve a empezar con lo que se repite.
  onCreadoYOtro: (id: string) => void;
}

function PasoActual({ asistente: a, unidades, categorias, sugeridas, vista, conPrecios }: Omit<AsistenteProductoProps, 'onCreado' | 'onCreadoYOtro'>) {
  const unidad = nombreUnidad(unidades, a.forma.unidad).toLowerCase();
  if (a.paso === 0) {
    return <PasoQueEs forma={a.forma} errores={a.errores} unidades={unidades} categorias={categorias} sugeridas={sugeridas} vista={vista} onTipo={a.elegirTipo}
      onUnidad={(code) => a.elegirUnidad(code, nombreUnidad(unidades, code))} onCambiar={a.cambiar} onMarcar={a.marcar} />;
  }
  if (a.paso === 1) {
    return <PasoPresentaciones tipo={a.forma.tipo} filas={a.filas} errores={a.errores} unidad={unidad} onCambiar={a.cambiarFila} onAgregar={a.agregarFila} onQuitar={a.quitarFila} />;
  }
  if (a.paso === 2) return <PasoPrecios filas={a.filas} errores={a.errores} unidad={unidad} conPrecios={conPrecios} onCambiar={a.cambiarFila} />;
  return <PasoRevisar vista={vista} producto={aNuevoProducto(a.forma, a.filas, conPrecios)} unidad={nombreUnidad(unidades, a.forma.unidad)}
    categoria={nombreCategoria(categorias, a.forma.categoria)} conPrecios={conPrecios} costo={costoEstimadoDe(a.filas)} errorServidor={a.errorServidor} />;
}

// Cada paso nuevo empieza arriba, no donde quedó el anterior.
function useArribaAlCambiar(valor: number) {
  const inicio = useRef<HTMLElement>(null);
  useEffect(() => {
    inicio.current?.scrollIntoView({ block: 'start' });
  }, [valor]);
  return inicio;
}

export function AsistenteProducto({ asistente: a, unidades, categorias, sugeridas, vista, conPrecios, onCreado, onCreadoYOtro }: AsistenteProductoProps) {
  const ultimo = a.paso === PASOS_PRODUCTO.length - 1;
  const inicio = useArribaAlCambiar(a.paso);
  // Crea y avisa a quien corresponde: ir a la lista o empezar otro.
  const crearY = async (despues: (id: string) => void) => {
    const id = await a.crear();
    if (id) despues(id);
  };
  const seguir = () => (ultimo ? void crearY(onCreado) : a.seguir());

  return (
    <div className="flex flex-col gap-5">
      <header ref={inicio} className="flex scroll-mt-5 items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">Productos</p>
          <h1 className="text-2xl font-semibold tracking-tight">Nuevo producto</h1>
        </div>
        <Link href={RUTA_PRODUCTOS} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
          <X size={16} aria-hidden /> Cancelar
        </Link>
      </header>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_1fr]">
        <aside className="lg:sticky lg:top-0 lg:self-start">
          <RielPasos pasos={PASOS_PRODUCTO} actual={a.paso} hecho={a.hecho} onIr={a.irA} />
        </aside>
        <div className="rounded-sheet bg-surface px-5 pt-5 shadow-card ring-1 ring-line md:px-6 md:pt-6">
          <div key={a.paso} className={ENTRA_PASO}>
            <PasoActual asistente={a} unidades={unidades} categorias={categorias} sugeridas={sugeridas} vista={vista} conPrecios={conPrecios} />
          </div>
          <BarraAccionesPaso
            textoSeguir={ultimo ? 'Crear producto' : (PASOS_PRODUCTO[a.paso + 1]?.ir ?? 'Seguir')}
            puedeVolver={a.paso > 0}
            enviando={a.enviando}
            nota="Los campos sin “opcional” son obligatorios."
            onAtras={a.atras}
            onSeguir={seguir}
            secundario={ultimo ? { texto: 'Guardar y crear otro', onClick: () => void crearY(onCreadoYOtro) } : undefined} />
        </div>
      </div>
    </div>
  );
}
