/**
 * SelectorProveedorRapido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Selector compacto de proveedor para el paso «Armar»:
 *            chips con los 4 más usados (franja deslizable en celular) y
 *            botón «Otro proveedor» que abre buscador y opción de crear.
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 99): elimina el paso separado de
 *            proveedor para elegirlo o cambiarlo en un toque sin salir.
 *
 * DEPENDE DE: components/ui/Input.tsx, components/erp/compras/HojaProveedor.tsx,
 *             lib/catalogo.ts, lib/cn.ts
 * USADO EN:   components/erp/compras/comprar/PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Search, Truck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
import type { useProveedores } from '@/hooks/useProveedores';
import { sinTildes } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import type { Proveedor, Recepcion } from '@/types/compras';
import { HojaProveedor } from '../HojaProveedor';

const MAX_CHIPS = 4;

interface SelectorProveedorRapidoProps {
  proveedores: ReturnType<typeof useProveedores>;
  proveedorId: string;
  onElegir: (id: string) => void;
  puedeCrear: boolean;
  recientes?: Recepcion[];
}

function ordenarMasUsados(activos: Proveedor[], recientes: Recepcion[] | undefined): Proveedor[] {
  const cuenta = new Map<string, number>();
  for (const r of recientes ?? []) cuenta.set(r.proveedorId, (cuenta.get(r.proveedorId) ?? 0) + 1);
  return [...activos].sort((a, b) => (cuenta.get(b.id) ?? 0) - (cuenta.get(a.id) ?? 0) || a.nombre.localeCompare(b.nombre, 'es'));
}

function ListaOtros({ filtrados, proveedorId, onElegir }: { filtrados: Proveedor[]; proveedorId: string; onElegir: (id: string) => void }) {
  if (filtrados.length === 0) return <p className="py-2 text-center text-xs text-muted">Nada coincide.</p>;
  return (
    <ul className="max-h-48 divide-y divide-line overflow-y-auto rounded-tile bg-surface ring-1 ring-line">
      {filtrados.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => onElegir(p.id)}
            className={cn('flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-light', proveedorId === p.id && 'bg-primary-soft font-semibold text-primary')}>
            <span className="min-w-0 truncate">{p.nombre}</span>
            <span className="flex-none text-xs text-muted">NIT {p.nit}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function BuscadorOtros({ lista, proveedorId, texto, onTexto, puedeCrear, onElegir, onCrear }: {
  lista: Proveedor[]; proveedorId: string; texto: string; onTexto: (t: string) => void;
  puedeCrear: boolean; onElegir: (id: string) => void; onCrear: () => void;
}) {
  const q = sinTildes(texto.trim());
  const filtrados = lista.filter((p) => !q || sinTildes(`${p.nombre} ${p.nit}`).includes(q));
  return (
    <div className="flex flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="min-w-0 flex-1">
          <Input icon={<Search size={16} aria-hidden />} placeholder="Nombre o NIT" value={texto} onChange={(e) => onTexto(e.target.value)} aria-label="Buscar otro proveedor" autoFocus />
        </div>
        {puedeCrear && (
          <button type="button" onClick={onCrear} className="inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-tile bg-surface px-3 text-sm font-semibold text-dark ring-1 ring-line hover:ring-dark sm:w-auto lg:h-11">
            <Plus size={16} aria-hidden /> Nuevo
          </button>
        )}
      </div>
      <ListaOtros filtrados={filtrados} proveedorId={proveedorId} onElegir={onElegir} />
    </div>
  );
}

function ChipsProveedor({ chips, proveedorId, abierto, onElegir, onOtro }: {
  chips: Proveedor[]; proveedorId: string; abierto: boolean; onElegir: (id: string) => void; onOtro: () => void;
}) {
  return (
    <div role="radiogroup" aria-label="Proveedores frecuentes" className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
      {chips.map((p) => {
        const elegido = proveedorId === p.id;
        return (
          <button key={p.id} type="button" role="radio" aria-checked={elegido} onClick={() => onElegir(p.id)}
            className={cn('inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:min-h-0',
              elegido ? 'bg-primary text-white ring-primary' : 'bg-surface text-dark ring-line hover:ring-dark')}>
            <Truck size={15} aria-hidden /> {p.nombre}
          </button>
        );
      })}
      <button type="button" aria-expanded={abierto} onClick={onOtro}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-light px-3.5 text-sm font-semibold text-dark ring-1 ring-line transition-colors hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:min-h-0">
        <Search size={15} aria-hidden /> Otro proveedor
      </button>
    </div>
  );
}

export function SelectorProveedorRapido({ proveedores, proveedorId, onElegir, puedeCrear, recientes }: SelectorProveedorRapidoProps) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [creando, setCreando] = useState(false);
  const activos = useMemo(() => ordenarMasUsados(proveedores.data.filter((p) => !p.archivado), recientes), [proveedores.data, recientes]);
  const chips = useMemo(() => {
    const top = activos.slice(0, MAX_CHIPS);
    const actual = activos.find((p) => p.id === proveedorId);
    return actual && !top.some((p) => p.id === actual.id) ? [actual, ...top.slice(0, MAX_CHIPS - 1)] : top;
  }, [activos, proveedorId]);
  const elegir = (id: string) => { onElegir(id); setAbierto(false); setTexto(''); };
  return (
    <section aria-label="Proveedor" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Proveedor</p>
        {proveedores.isLoading && activos.length === 0 && <span className="text-xs text-muted">Cargando…</span>}
      </div>
      <ChipsProveedor chips={chips} proveedorId={proveedorId} abierto={abierto} onElegir={elegir} onOtro={() => setAbierto((v) => !v)} />
      {abierto && <BuscadorOtros lista={activos} proveedorId={proveedorId} texto={texto} onTexto={setTexto} puedeCrear={puedeCrear} onElegir={elegir} onCrear={() => setCreando(true)} />}
      {creando && (
        <HojaProveedor proveedor={null} enviando={proveedores.enviando} onGuardar={(d) => proveedores.guardar(null, d)}
          onListo={(p) => { elegir(p.id); setCreando(false); }} onCerrar={() => setCreando(false)}
          existentes={proveedores.data} textoUsar="Elegir ese" onUsarExistente={(p) => { elegir(p.id); setCreando(false); }} />
      )}
    </section>
  );
}
