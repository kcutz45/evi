/**
 * ElegirArchivo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primer paso de la subida masiva: bajar la plantilla, llenarla
 *            y elegir el archivo (o soltarlo encima).
 *
 * POR QUÉ EXISTE: Quien nunca ha subido un Excel debe saber qué va en cada
 *            columna antes de elegir el archivo.
 *
 * DEPENDE DE: lib/importarProductos.ts (columnas)
 * USADO EN:   components/erp/productos/importar/PantallaImportar.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, Download, FileSpreadsheet, LoaderCircle } from 'lucide-react';
import { useState, type DragEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { COLUMNAS } from '@/lib/importarProductos';

const PLANTILLA = '/assets/plantillas/productos-evi.xlsx';

function Paso({ numero, titulo, texto, children }: { numero: number; titulo: string; texto: string; children?: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 p-4 md:p-5">
      <div className="flex items-start gap-3">
        <span className="tabular grid size-7 flex-none place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary dark:text-dark" aria-hidden>{numero}</span>
        <div className="min-w-0"><h2 className="font-semibold leading-7 text-dark">{titulo}</h2><p className="text-sm text-muted">{texto}</p></div>
      </div>
      {children && <div className="sm:pl-10">{children}</div>}
    </li>
  );
}

function QueLleva() {
  return (
    <details className="group">
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-primary dark:text-dark lg:min-h-9 [&::-webkit-details-marker]:hidden">
        Qué va en cada columna <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <dl className="mt-1 grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
        {COLUMNAS.map((c) => (
          <div key={c.id} className="flex flex-col border-t border-line py-2">
            <dt className="text-sm font-medium text-dark">{c.titulo}</dt><dd className="text-xs text-muted">{c.ayuda || 'Opcional.'}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function ZonaArchivo({ leyendo, onElegir }: { leyendo: boolean; onElegir: (f: File) => void }) {
  const [encima, setEncima] = useState(false);
  const soltar = (e: DragEvent) => {
    e.preventDefault();
    setEncima(false);
    const f = e.dataTransfer.files[0];
    if (f && !leyendo) onElegir(f);
  };
  return (
    <label onDragOver={(e) => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)} onDrop={soltar}
      className={cn('flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border-2 border-dashed px-4 py-5 text-center transition-colors focus-within:ring-2 focus-within:ring-primary',
        encima ? 'border-primary bg-primary-soft' : 'border-line bg-light hover:border-primary/50')}>
      {leyendo ? <LoaderCircle size={24} className="motion-safe:animate-spin text-muted" aria-hidden /> : <FileSpreadsheet size={24} strokeWidth={1.75} className="text-primary dark:text-dark" aria-hidden />}
      <span className="text-sm font-semibold text-dark">{leyendo ? 'Revisando el archivo…' : 'Elegir archivo'}</span>
      <span className="text-xs text-muted">Excel (.xlsx) o CSV</span>
      <input type="file" className="sr-only" disabled={leyendo} accept=".xlsx,.xlsm,.xls,.csv"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onElegir(f); }} />
    </label>
  );
}

export function ElegirArchivo({ leyendo, error, onElegir }: { leyendo: boolean; error: string | null; onElegir: (f: File) => void }) {
  return (
    <ol className="divide-y divide-line rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <Paso numero={1} titulo="Descargue la plantilla" texto="Trae los títulos listos y una hoja con ejemplos.">
        <a href={PLANTILLA} download className="inline-flex min-h-11 items-center gap-2 rounded-tile px-4 text-sm font-semibold text-dark ring-1 ring-line hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-10">
          <Download size={16} aria-hidden /> Descargar plantilla
        </a>
      </Paso>
      <Paso numero={2} titulo="Llene una fila por producto" texto="Solo el nombre es obligatorio. También puede usar su propio Excel si tiene títulos."><QueLleva /></Paso>
      <Paso numero={3} titulo="Suba el archivo" texto="Antes de guardar verá qué está listo y qué falta corregir.">
        {error && <p role="alert" className="mb-3 rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{error}</p>}
        <ZonaArchivo leyendo={leyendo} onElegir={onElegir} />
      </Paso>
    </ol>
  );
}
