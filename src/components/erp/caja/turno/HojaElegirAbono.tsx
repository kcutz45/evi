/**
 * HojaElegirAbono.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente desde /caja («Cobrar abono») para elegir
 *            un cliente que debe y saltar directo a cobrar su abono en
 *            /clientes/[id]?abonar=1.
 *
 * POR QUÉ EXISTE: Punto 17: el dueño pidió cobrar abonos tanto en
 *            Clientes como en Caja. Reutiliza useClientes(companyId) y
 *            permite filtrar escribiendo, moverse con ↑/↓ y elegir Enter.
 *
 * DEPENDE DE: components/ui (Hoja, Button), hooks/useClientes.ts,
 *             hooks/useFocoConFlechas.ts, lib/fiado.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/ModalesCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronRight, Loader2, Search, X } from 'lucide-react';
import { useMemo, useRef, type KeyboardEvent } from 'react';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useClientes } from '@/hooks/useClientes';
import { useFocoConFlechas } from '@/hooks/useFocoConFlechas';
import { tieneMouse } from '@/lib/dispositivo';
import { esSinNit } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { CuentaCliente } from '@/types/clientes';

interface HojaElegirAbonoProps {
  companyId: string;
  onElegir: (clienteId: string) => void;
  onCerrar: () => void;
}

function BuscadorDeudores({ inputRef, texto, buscando, hayResultados, onTexto, onEnter, onBajar }: {
  inputRef: React.RefObject<HTMLInputElement>;
  texto: string;
  buscando: boolean;
  hayResultados: boolean;
  onTexto: (t: string) => void;
  onEnter: () => void;
  onBajar: () => void;
}) {
  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && hayResultados) { e.preventDefault(); onBajar(); }
    else if (e.key === 'Enter' && hayResultados) { e.preventDefault(); onEnter(); }
  };
  return (
    <label className="flex min-h-11 w-full items-center gap-2.5 rounded-tile bg-light px-3.5 ring-1 ring-fuerte/25 focus-within:ring-2 focus-within:ring-fuerte">
      <Search size={17} className="flex-none text-dark/70" aria-hidden />
      <input ref={inputRef} value={texto} onChange={(e) => onTexto(e.target.value)} onKeyDown={alTeclear}
        autoFocus={tieneMouse()} placeholder="Busque por nombre o NIT…" aria-label="Buscar cliente que debe"
        className="min-w-0 flex-1 bg-transparent text-base lg:text-sm text-dark outline-none placeholder:text-muted" />
      {buscando ? <Loader2 size={15} className="animate-spin text-muted" aria-hidden /> : texto && (
        <button type="button" tabIndex={-1} aria-label="Limpiar búsqueda" onClick={() => onTexto('')}
          className="grid size-8 place-items-center rounded text-muted hover:bg-track hover:text-dark"><X size={14} aria-hidden /></button>
      )}
    </label>
  );
}

function FilaDeudor({ c, onElegir, onSubirAlBuscador, esPrimero }: {
  c: CuentaCliente; onElegir: () => void; onSubirAlBuscador: () => void; esPrimero: boolean;
}) {
  const nitTexto = esSinNit(c.nit) ? 'Sin NIT' : `NIT ${c.nit}`;
  const alTeclear = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowUp' && esPrimero) { e.preventDefault(); onSubirAlBuscador(); }
  };
  return (
    <li>
      <button type="button" onClick={onElegir} onKeyDown={alTeclear}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-tile bg-surface px-3.5 py-2.5 text-left ring-1 ring-line transition-colors hover:bg-track focus-visible:ring-2 focus-visible:ring-fuerte">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-dark">{c.nombre}</span>
          <span className="block truncate font-mono text-xs text-muted">{nitTexto}</span>
        </span>
        <span className="flex flex-none items-center gap-1.5">
          <span className="text-sm font-semibold text-gold-ink"><CifraTabla monto={c.debe} /></span>
          <ChevronRight size={15} className="text-muted" aria-hidden />
        </span>
      </button>
    </li>
  );
}

function CuerpoDeudores({ deudores, totalCargado, isLoading, error, texto, listaRef, inputRef, onElegir, onRecargar }: {
  deudores: CuentaCliente[]; totalCargado: number; isLoading: boolean; error: string | null; texto: string;
  listaRef: React.RefObject<HTMLUListElement>; inputRef: React.RefObject<HTMLInputElement>;
  onElegir: (id: string) => void; onRecargar: () => void;
}) {
  if (isLoading && totalCargado === 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden />
        <span>Cargando clientes con saldo…</span>
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-3 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
        <span>{error}</span>
        <Button variant="soft" onClick={onRecargar}>Reintentar</Button>
      </div>
    );
  }
  if (deudores.length === 0) {
    return (
      <VacioErp compacto className="ring-1 ring-line"
        mensaje={texto.trim() ? `Ningún cliente con saldo coincide con «${texto.trim()}».` : 'No hay saldos pendientes.'} />
    );
  }
  return (
    <ul ref={listaRef} className="flex flex-col gap-1.5 p-0.5">
      {deudores.map((c, i) => (
        <FilaDeudor key={c.id} c={c} esPrimero={i === 0}
          onElegir={() => onElegir(c.id)} onSubirAlBuscador={() => inputRef.current?.focus()} />
      ))}
    </ul>
  );
}

export function HojaElegirAbono({ companyId, onElegir, onCerrar }: HojaElegirAbonoProps) {
  const { data, isLoading, error, texto, buscar, buscando, recargar } = useClientes(companyId);
  const deudores = useMemo(() => data.filter((c) => c.debe > 0), [data]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listaRef = useFocoConFlechas<HTMLUListElement>({ clave: deudores.length });
  const enfocarPrimero = () => listaRef.current?.querySelector<HTMLButtonElement>('button')?.focus();

  return (
    <Hoja titulo="Cliente" subtitulo="Seleccione al cliente con saldo pendiente para registrar su abono." onCerrar={onCerrar}>
      <BuscadorDeudores inputRef={inputRef} texto={texto} buscando={buscando} hayResultados={deudores.length > 0}
        onTexto={buscar} onEnter={() => { if (deudores[0]) onElegir(deudores[0].id); }} onBajar={enfocarPrimero} />
      <CuerpoDeudores deudores={deudores} totalCargado={data.length} isLoading={isLoading} error={error} texto={texto}
        listaRef={listaRef} inputRef={inputRef} onElegir={onElegir} onRecargar={recargar} />
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex justify-end border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button variant="ghost" onClick={onCerrar}>Cerrar</Button>
      </div>
    </Hoja>
  );
}
