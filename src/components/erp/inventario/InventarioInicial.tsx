/**
 * InventarioInicial.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de inventario inicial: dónde está la mercadería,
 *            qué productos, cuántos y a qué costo; total y confirmar.
 *
 * POR QUÉ EXISTE: Fase 3. Al arrancar, la tienda ya tiene mercadería:
 *            esto la deja en el Kardex con su costo, en un documento
 *            II-000001. Solo pinta: el estado vive en
 *            hooks/useInventarioInicial.ts.
 *
 * DEPENDE DE: BuscadorProducto, FilaInicial, ChipsUbicacion, PieConfirmar, SinExistenciaInicial
 * USADO EN:   app/(erp)/inventario/inicial/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, History } from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/formatCurrency';
import { llevaExistencia, sinExistencia } from '@/lib/inventario';
import { RUTA_INVENTARIO, RUTA_MOVIMIENTOS } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { Existencia, LineaInicial, Ubicacion } from '@/types/inventario';
import { BuscadorProducto } from './BuscadorProducto';
import { FilaInicial } from './FilaInicial';
import { ChipsUbicacion } from './ChipsUbicacion';
import { PieConfirmar } from './PieConfirmar';
import { SinExistenciaInicial } from './SinExistenciaInicial';

interface InventarioInicialProps {
  productos: Producto[];
  existencias: Existencia[];
  ubicaciones: Ubicacion[];
  ubicacion: string;
  lineas: LineaInicial[];
  faltas: Map<string, string | null>;
  avisos: Map<string, string[]>;
  intento: boolean;
  total: number;
  enviando: boolean;
  onUbicacion: (id: string) => void;
  onAgregar: (p: Producto, presentacionId?: string) => void;
  onCambiar: (clave: string, cambio: Partial<LineaInicial>) => void;
  onQuitar: (clave: string) => void;
  // Revisa las líneas; true = todo listo para el resumen.
  onRevisar: () => boolean;
  onConfirmar: () => void;
}

const PASOS = [
  ['¿Dónde está?', 'Seleccione Tienda o Bodega arriba.'],
  ['Agregue productos', 'Buscalos, escanee su código o presione «Agregar» en los que no tienen existencia.'],
  ['Cuánto hay y a qué costo', 'Anote la cantidad y el costo de cada uno; al final, revise y confirme.'],
];

// Lo que se ve mientras la lista está vacía: cómo se hace, en tres pasos.
function ComoSeHace() {
  return (
    <ol className="grid grid-cols-1 gap-2 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:grid-cols-3">
      {PASOS.map(([titulo, texto], i) => (
        <li key={titulo} className="flex gap-3">
          <span className="grid size-7 flex-none place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">{i + 1}</span>
          <div><p className="text-sm font-semibold text-dark">{titulo}</p><p className="text-xs text-muted">{texto}</p></div>
        </li>
      ))}
    </ol>
  );
}

function Cabecera() {
  return (
    <header className="flex flex-col gap-2">
      <Link href={RUTA_INVENTARIO} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0">
        <ArrowLeft size={16} aria-hidden /> Inventario
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Inventario inicial</h1>
        <Link href={`${RUTA_MOVIMIENTOS}?tipo=inicial`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline lg:min-h-0">
          <History size={16} aria-hidden /> Ver los ya cargados
        </Link>
      </div>
      <p className="max-w-2xl text-sm font-normal text-muted">
        Cuente lo que ya tiene y anote su costo. Así EVI sabe cuánto hay y cuánto gana en cada venta.
      </p>
    </header>
  );
}

export function InventarioInicial(props: InventarioInicialProps) {
  const porId = new Map(props.productos.map((p) => [p.id, p]));
  const n = props.lineas.length;
  const donde = props.ubicaciones.find((u) => u.id === props.ubicacion)?.nombre ?? '';
  return (
    <div className="flex flex-col gap-5">
      <Cabecera />
      <ChipsUbicacion etiqueta="¿Dónde está?" ubicaciones={props.ubicaciones} elegida={props.ubicacion} onElegir={props.onUbicacion} />
      <BuscadorProducto productos={props.productos.filter(llevaExistencia)} onElegir={props.onAgregar} />
      {props.lineas.length === 0 ? (
        <ComoSeHace />
      ) : (
        <ul className="flex flex-col gap-2">
          {props.lineas.map((l) => {
            const producto = porId.get(l.productoId);
            if (!producto) return null;
            return <FilaInicial key={l.clave} linea={l} producto={producto} falta={props.intento ? props.faltas.get(l.clave) ?? null : null}
              avisos={props.avisos.get(l.clave) ?? []}
              onCambiar={(c) => props.onCambiar(l.clave, c)} onQuitar={() => props.onQuitar(l.clave)} />;
          })}
        </ul>
      )}
      <SinExistenciaInicial productos={sinExistencia(props.productos, props.existencias, new Set(props.lineas.map((l) => l.productoId)))}
        abierta={n === 0} onAgregar={(p) => props.onAgregar(p)} />
      <PieConfirmar total={props.total} lineas={n} enviando={props.enviando}
        frase={<>Va a cargar {n} línea{n === 1 ? '' : 's'} por {formatCurrency(props.total)} en <span className="underline">{donde}</span>.</>}
        avisos={[...props.avisos.values()].flat().length} onRevisar={props.onRevisar} onConfirmar={props.onConfirmar} />
    </div>
  );
}
