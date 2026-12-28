/**
 * BuscarClienteVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La parte «buscar» de la hoja de cliente en Vender: campo,
 *            resultados con NIT y teléfono, y un cursor de teclado
 *            (↑ ↓ mueven, Enter elige el marcado).
 *
 * POR QUÉ EXISTE: Pedido del cliente (17-dic-2026): al escribir «julia»
 *            seguía resaltado «Consumidor final (Enter)» arriba de todo y
 *            parecía que Enter lo iba a elegir. Ahora, con texto, primero
 *            van las coincidencias y la primera queda marcada; «Consumidor
 *            final» baja al final. Lo elegido antes solo lleva el check.
 *
 * DEPENDE DE: components/ui/Button, lib/clientesVenta.ts, lib/cn.ts
 * USADO EN:   components/erp/vender/HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Loader2, Search, UserPlus, Users, X } from 'lucide-react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { esConsumidorFinal } from '@/lib/clientesVenta';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import type { ClienteVenta } from '@/types/ventas';

// Pie fijo de las hojas de cliente.
export const PIE_HOJA = 'sticky -bottom-6 -mx-5 -mb-6 mt-1 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6';

/** null = Consumidor final. */
export type OpcionBuscar = ClienteVenta | null;

// Con texto, las coincidencias primero; sin texto, Consumidor final arriba (Enter vacío = CF).
export function opcionesCliente(lista: ClienteVenta[], texto: string): OpcionBuscar[] {
  const clientes = lista.filter((c) => !esConsumidorFinal(c));
  return texto.trim() ? [...clientes, null] : [null, ...clientes];
}

function datosDe(c: ClienteVenta): string {
  const nit = c.nit.toUpperCase() === 'CF' ? 'Sin NIT' : `NIT ${c.nit}`;
  return c.telefono ? `${nit} · Tel. ${c.telefono}` : nit;
}

function OpcionCliente({ titulo, subtitulo, marcado, elegido, icono, onClick }: {
  titulo: string; subtitulo: string; marcado: boolean; elegido: boolean; icono?: ReactNode; onClick: () => void;
}) {
  return (
    <li>
      <button type="button" onClick={onClick} aria-current={marcado || undefined}
        className={cn(
          'flex min-h-[52px] w-full items-center justify-between gap-3 rounded-tile px-3 py-2 text-left ring-1 transition-colors',
          marcado ? 'bg-primary-soft text-dark ring-primary' : 'bg-surface text-dark ring-line hover:bg-track',
        )}>
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {icono}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{titulo}</span>
            <span className="tabular block truncate text-xs opacity-75">{subtitulo}</span>
          </span>
        </span>
        <span className="flex flex-none items-center gap-2">
          {marcado && <kbd className="hidden rounded px-1.5 py-0.5 text-xs text-muted lg:inline">Enter</kbd>}
          {elegido && <Check size={16} aria-label="Elegido ahora" />}
        </span>
      </button>
    </li>
  );
}

interface BuscarClienteVentaProps {
  texto: string; buscando: boolean; opciones: OpcionBuscar[]; cursor: number; actual: ClienteVenta | null;
  onTexto: (t: string) => void; onCursor: (i: number) => void; onEnterCampo: () => void;
  onElegir: (c: OpcionBuscar) => void; onNuevo: () => void; onCerrar: () => void;
}

function CampoBuscar({ texto, buscando, opciones, cursor, onTexto, onCursor, onEnterCampo }: BuscarClienteVentaProps) {
  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); onEnterCampo(); return; }
    const paso = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (paso === 0 || opciones.length === 0) return;
    e.preventDefault();
    onCursor((cursor + paso + opciones.length) % opciones.length);
  };
  return (
    <label className="flex h-11 w-full items-center gap-2.5 rounded-tile bg-light px-3.5 ring-1 ring-fuerte/25 focus-within:ring-2 focus-within:ring-fuerte">
      <Search size={17} className="flex-none text-dark/70" aria-hidden />
      <input value={texto} onChange={(e) => onTexto(e.target.value)} onKeyDown={alTeclear} autoFocus={tieneMouse()}
        placeholder="NIT o nombre" aria-label="Buscar cliente por NIT o nombre"
        className="min-w-0 flex-1 bg-transparent text-base lg:text-sm text-dark outline-none placeholder:text-muted" />
      {buscando ? <Loader2 size={15} className="animate-spin text-muted" aria-hidden /> : texto && (
        <button type="button" tabIndex={-1} aria-label="Limpiar búsqueda" onClick={() => onTexto('')}
          className="grid size-6 place-items-center rounded text-muted hover:bg-track hover:text-dark"><X size={14} aria-hidden /></button>
      )}
    </label>
  );
}

export function BuscarClienteVenta(props: BuscarClienteVentaProps) {
  const { texto, buscando, opciones, cursor, actual, onElegir, onNuevo, onCerrar } = props;
  const q = texto.trim();
  const sinCoincidencias = !buscando && q.length > 0 && opciones.every((o) => o === null);
  return (
    <>
      <CampoBuscar {...props} />
      <ul className="flex flex-col gap-1.5 p-0.5">
        {sinCoincidencias && (
          <li className="flex flex-col items-center gap-2 rounded-tile bg-light px-4 py-4 text-center ring-1 ring-line">
            <p className="text-xs text-muted">No existe «{q}». Puede registrarlo ahora.</p>
            <Button variant="soft" icon={<UserPlus size={14} aria-hidden />} onClick={onNuevo}>Registrar «{q}»</Button>
          </li>
        )}
        {opciones.map((o, i) => o === null ? (
          <OpcionCliente key="cf" titulo="Consumidor final" subtitulo="NIT CF · seguir sin datos" marcado={!sinCoincidencias && i === cursor}
            elegido={esConsumidorFinal(actual)} icono={<Users size={16} aria-hidden />} onClick={() => onElegir(null)} />
        ) : (
          <OpcionCliente key={o.id} titulo={o.nombre} subtitulo={datosDe(o)} marcado={i === cursor}
            elegido={actual?.id === o.id} onClick={() => onElegir(o)} />
        ))}
      </ul>
      <div className={cn('flex items-center justify-between gap-2', PIE_HOJA)}>
        <Button variant="soft" icon={<UserPlus size={15} aria-hidden />} onClick={onNuevo}>Nuevo cliente</Button>
        <Button variant="ghost" onClick={onCerrar}>Cerrar</Button>
      </div>
    </>
  );
}
