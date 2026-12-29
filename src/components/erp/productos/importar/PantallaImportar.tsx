/**
 * PantallaImportar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Subir productos desde Excel, de principio a fin: elegir,
 *            revisar, subir y ver el resultado.
 *
 * POR QUÉ EXISTE: Pedido del dueño (27-dic-2026): después del primer
 *            producto, cargar los demás de una sola vez.
 *
 * DEPENDE DE: hooks/useImportarProductos.ts, ElegirArchivo, RevisarFilas
 * USADO EN:   app/(erp)/productos/importar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import type { FallaFila, Importacion } from '@/hooks/useImportarProductos';
import { MAX_FILAS_ARCHIVO } from '@/lib/importarProductos';
import { RUTA_INVENTARIO_INICIAL, RUTA_PRODUCTOS } from '@/lib/routes';
import { CabeceraPantalla } from '../../CabeceraPantalla';
import { ElegirArchivo } from './ElegirArchivo';
import { RevisarFilas } from './RevisarFilas';

const ENLACE = 'inline-flex min-h-11 items-center justify-center rounded-tile px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-10';

function Subiendo({ hechos, total }: { hechos: number; total: number }) {
  return (
    <section aria-live="polite" className="flex flex-col gap-3 rounded-sheet bg-surface p-5 shadow-card ring-1 ring-line">
      <p className="tabular font-semibold text-dark">Subiendo {hechos} de {total}</p>
      <svg viewBox="0 0 100 6" preserveAspectRatio="none" role="progressbar" aria-label="Productos subidos" aria-valuemin={0} aria-valuemax={total} aria-valuenow={hechos} className="h-2 w-full overflow-hidden rounded-full">
        <rect width={100} height={6} className="fill-track" />
        <rect width={total > 0 ? (hechos / total) * 100 : 0} height={6} className="fill-primary transition-all duration-300" />
      </svg>
      <p className="text-sm text-muted">No cierre esta pantalla.</p>
    </section>
  );
}

function Fallas({ fallas, onReintentar }: { fallas: FallaFila[]; onReintentar: () => void }) {
  return (
    <section className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-gold-dark/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-gold-ink">No se crearon {fallas.length}</h2>
        <Button variant="soft" onClick={onReintentar}>Reintentar</Button>
      </div>
      <ul className="divide-y divide-line">
        {fallas.map((f) => <li key={f.numero} className="py-2 text-sm"><span className="font-medium text-dark">Fila {f.numero} · {f.nombre}</span><span className="block text-muted">{f.aviso}</span></li>)}
      </ul>
    </section>
  );
}

function Resultado({ i }: { i: Importacion }) {
  return (
    <div className="flex flex-col gap-4">
      {i.creados > 0 && (
        <section className="flex flex-col items-center gap-3 rounded-sheet bg-surface px-5 py-8 text-center shadow-card ring-1 ring-line">
          <span className="grid size-12 place-items-center rounded-full bg-mint-soft text-mint-dark"><CheckCircle2 size={24} aria-hidden /></span>
          <h2 className="tabular text-xl font-semibold tracking-tight">{i.creados === 1 ? '1 producto creado' : `${i.creados} productos creados`}</h2>
          <p className="text-sm text-muted">Falta registrar la existencia de cada producto.</p>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link href={RUTA_INVENTARIO_INICIAL} className={`${ENLACE} bg-fuerte text-fuerte-ink hover:bg-fuerte-soft`}>Cargar existencias</Link>
            <Link href={RUTA_PRODUCTOS} className={`${ENLACE} text-dark ring-1 ring-line hover:bg-track`}>Ver productos</Link>
          </div>
        </section>
      )}
      {i.error && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{i.error}</p>}
      {i.fallas.length > 0 && <Fallas fallas={i.fallas} onReintentar={i.reintentar} />}
      <button type="button" onClick={i.reiniciar} className="min-h-11 self-center px-3 text-sm font-semibold text-primary dark:text-dark">Subir otro archivo</button>
    </div>
  );
}

export function PantallaImportar({ i, conPrecios }: { i: Importacion; conPrecios: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <CabeceraPantalla volver={{ href: RUTA_PRODUCTOS, texto: 'Productos' }} Icon={FileSpreadsheet} titulo="Subir productos desde Excel"
        frase={`Hasta ${MAX_FILAS_ARCHIVO.toLocaleString('en-US')} productos por archivo.`} numeros={[]} />
      {(i.fase === 'elegir' || i.fase === 'leyendo') && <ElegirArchivo leyendo={i.fase === 'leyendo'} error={i.error} onElegir={i.elegir} />}
      {i.fase === 'revisar' && <RevisarFilas archivo={i.archivo} filas={i.filas} categoriasNuevas={i.categoriasNuevas} conPrecios={conPrecios} error={i.error} onSubir={i.subir} onOtro={i.reiniciar} />}
      {i.fase === 'subiendo' && <Subiendo {...i.avance} />}
      {i.fase === 'listo' && <Resultado i={i} />}
    </div>
  );
}
