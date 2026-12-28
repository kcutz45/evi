/**
 * CabeceraFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La tarjeta de perfil de un cliente o proveedor, en una sola caja a todo el
 *            ancho: quién es, su saldo a la derecha y sus cuatro datos de contacto abajo.
 *            También el recuadro celeste con la cifra que manda.
 *
 * POR QUÉ EXISTE: Referencia «Employee Detail» del dueño (28-dic-2026): perfil arriba, pestañas
 *            debajo. En teléfono los datos van plegados para que el saldo quede cerca.
 *
 * DEPENDE DE: ficha/DatoContacto.tsx, lib/cn.ts
 * USADO EN:   PerfilCliente, PerfilProveedor, SaldoCliente, SaldoProveedor, PerfilProducto
 * ---------------------------------------------------------------
 */
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { DatoContacto, SIN_DATO, type DatoFicha } from './DatoContacto';

export { SIN_DATO, type DatoFicha } from './DatoContacto';

// En teléfono, los dos primeros a la vista y el resto al tocar.
function DatosPlegados({ datos }: { datos: DatoFicha[] }) {
  const corto = datos.filter((d) => d.valor !== SIN_DATO).slice(0, 2).map((d) => d.corto ?? d.valor).join(' · ');
  return (
    <details className="group -mb-2 border-t border-line sm:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 truncate">{corto || 'Datos'}</span>
        <span className="flex-none font-medium text-dark">Datos</span>
        <ChevronDown size={16} aria-hidden className="flex-none transition-transform group-open:rotate-180" />
      </summary>
      <dl className="flex flex-col gap-3 pb-3 pt-1">{datos.map((d) => <DatoContacto key={d.texto} d={d} />)}</dl>
    </details>
  );
}

interface CabeceraFichaProps {
  etiqueta: string;
  imagen: ReactNode;
  titulo: string;
  subtitulo: string;
  estado?: ReactNode;
  resumen: ReactNode;
  datos: DatoFicha[];
}

export function CabeceraFicha({ etiqueta, imagen, titulo, subtitulo, estado, resumen, datos }: CabeceraFichaProps) {
  return (
    <section aria-label={etiqueta} className="flex min-w-0 flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:gap-4 md:p-5">
      <div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-center md:gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="flex min-w-0 items-center gap-3.5">
          {imagen}
          <div className="flex min-w-0 flex-col items-start gap-1">
            <h1 className="max-w-full break-words text-lg font-semibold leading-tight tracking-tight text-dark md:text-2xl">{titulo}</h1>
            <p className="max-w-full break-words text-sm text-muted">{subtitulo}</p>
            {estado && <div className="flex flex-wrap gap-x-3 gap-y-1">{estado}</div>}
          </div>
        </div>
        <div className="min-w-0">{resumen}</div>
      </div>
      <DatosPlegados datos={datos} />
      <dl className="hidden grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-3.5 sm:grid lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-line">
        {datos.map((d) => <DatoContacto key={d.texto} d={d} />)}
      </dl>
    </section>
  );
}

interface ResumenCelesteProps {
  titulo: string;
  valor: string;
  detalle?: string;
  // Lo que requiere atención (vencido, bajo el mínimo): en dorado.
  aviso?: string;
  // A la derecha de la cifra: crédito disponible.
  segundo?: { titulo: string; valor: string };
  children?: ReactNode;
}

export function ResumenCeleste({ titulo, valor, detalle, aviso, segundo, children }: ResumenCelesteProps) {
  return (
    <div className="flex h-full flex-col justify-center gap-2 rounded-card bg-primary-soft p-3.5">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <div className="min-w-0">
            <h2 className="text-xs font-medium text-muted">{titulo}</h2>
            <p className="tabular text-2xl font-semibold leading-tight tracking-tight text-dark">{valor}</p>
          </div>
          {segundo && <p className="tabular flex-none pb-0.5 text-right text-sm font-semibold text-dark"><span className="block text-xs font-normal text-muted">{segundo.titulo}</span>{segundo.valor}</p>}
        </div>
        {detalle && <p className="text-xs text-muted">{detalle}</p>}
      </div>
      {aviso && <p className="rounded-tile bg-gold-soft px-2.5 py-1 text-xs font-medium text-gold-ink">{aviso}</p>}
      {children}
    </div>
  );
}

// Avance de 0 a 100: crédito utilizado o existencia contra el mínimo.
export function BarraFicha({ avance, atender = false }: { avance: number; atender?: boolean }) {
  const ancho = Math.min(100, Math.max(0, avance));
  return (
    <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1.5 w-full rounded-full" aria-hidden>
      <rect width={100} height={4} className="fill-surface" />
      <rect width={ancho} height={4} className={atender ? 'fill-gold' : 'fill-primary dark:fill-mint'} />
    </svg>
  );
}
