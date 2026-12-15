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
 * USADO EN:   app/(erp)/inventario/inicial/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/formatCurrency';
import { llevaExistencia } from '@/lib/inventario';
import { RUTA_INVENTARIO } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { LineaInicial, Ubicacion } from '@/types/inventario';
import { BuscadorProducto } from './BuscadorProducto';
import { FilaInicial } from './FilaInicial';
import { ChipsUbicacion } from './ChipsUbicacion';
import { PieConfirmar } from './PieConfirmar';

interface InventarioInicialProps {
  productos: Producto[];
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

export function InventarioInicial(props: InventarioInicialProps) {
  const porId = new Map(props.productos.map((p) => [p.id, p]));
  const n = props.lineas.length;
  const donde = props.ubicaciones.find((u) => u.id === props.ubicacion)?.nombre ?? '';
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={RUTA_INVENTARIO} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0">
          <ArrowLeft size={16} aria-hidden /> Inventario
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Inventario inicial</h1>
        <p className="max-w-2xl text-sm font-normal text-muted">
          Contá lo que ya tenés y anotá cuánto te costó. Así EVI sabe cuánto hay y cuánto ganás en cada venta.
        </p>
      </header>
      <ChipsUbicacion etiqueta="¿Dónde está?" ubicaciones={props.ubicaciones} elegida={props.ubicacion} onElegir={props.onUbicacion} />
      <BuscadorProducto productos={props.productos.filter(llevaExistencia)} onElegir={props.onAgregar} />
      {props.lineas.length === 0 ? (
        <p className="rounded-card bg-surface px-6 py-10 text-center text-sm font-medium text-muted ring-1 ring-line">
          Buscá el primer producto o escaneá su código.
        </p>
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
      <PieConfirmar total={props.total} lineas={n} enviando={props.enviando}
        frase={<>Vas a cargar {n} línea{n === 1 ? '' : 's'} por {formatCurrency(props.total)} en <span className="underline">{donde}</span>.</>}
        avisos={[...props.avisos.values()].flat().length} onRevisar={props.onRevisar} onConfirmar={props.onConfirmar} />
    </div>
  );
}
