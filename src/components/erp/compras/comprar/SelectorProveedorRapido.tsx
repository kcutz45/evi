/**
 * SelectorProveedorRapido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscador de proveedor: al entrar muestra los más frecuentes,
 *            al escribir filtra y, al final, permite agregar uno nuevo con
 *            el nombre ya escrito.
 *
 * POR QUÉ EXISTE: Las tarjetas de proveedor ocupaban demasiado; el dueño
 *            pidió una lista que aparezca al usar el buscador (26-dic-2026).
 *
 * DEPENDE DE: components/erp/compras/HojaProveedor.tsx, lib/catalogo.ts
 * USADO EN:   components/erp/compras/comprar/PasosInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Search } from 'lucide-react';
import { useMemo, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Input } from '@/components/ui/Input';
import type { useProveedores } from '@/hooks/useProveedores';
import { sinTildes } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { textoCredito } from '@/lib/proveedores';
import type { Proveedor, Recepcion } from '@/types/compras';
import { Avatar } from '../../ficha/Avatar';
import { HojaProveedor } from '../HojaProveedor';

const MAX_FRECUENTES = 5;
const ID_LISTA = 'proveedores-sugeridos';

interface SelectorProveedorRapidoProps {
  proveedores: ReturnType<typeof useProveedores>;
  // Al cambiar de proveedor: la lista aparece de una vez.
  abrirYa: boolean;
  onElegir: (id: string) => void;
  puedeCrear: boolean;
  recientes?: Recepcion[];
}

function ordenarMasUsados(activos: Proveedor[], recientes: Recepcion[] | undefined): Proveedor[] {
  const cuenta = new Map<string, number>();
  for (const r of recientes ?? []) cuenta.set(r.proveedorId, (cuenta.get(r.proveedorId) ?? 0) + 1);
  return [...activos].sort((a, b) => (cuenta.get(b.id) ?? 0) - (cuenta.get(a.id) ?? 0) || a.nombre.localeCompare(b.nombre, 'es'));
}

export const detalleDe = (p: Proveedor) => [p.contacto, textoCredito(p.diasCredito)].filter(Boolean).join(' · ');

function Lista({ titulo, lista, activo, nuevo, onElegir, onCrear }: {
  titulo: string; lista: Proveedor[]; activo: number; nuevo: string | null; onElegir: (id: string) => void; onCrear: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line motion-safe:animate-step-in">
      <p className="px-3.5 pb-1 pt-3 text-xs font-semibold text-muted">{titulo}</p>
      <ul id={ID_LISTA} role="listbox" aria-label={titulo} className="max-h-72 overflow-y-auto">
        {lista.map((p, i) => (
          <li key={p.id} role="option" aria-selected={i === activo} id={`${ID_LISTA}-${i}`}>
            <button type="button" tabIndex={-1} onClick={() => onElegir(p.id)}
              className={cn('flex min-h-12 w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-primary-soft', i === activo && 'bg-primary-soft')}>
              <Avatar nombre={p.nombre} />
              <span className="min-w-0"><span className="block break-words text-sm font-semibold text-dark">{p.nombre}</span><span className="block truncate text-xs text-muted">{detalleDe(p)}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {nuevo !== null && (
        <button type="button" onClick={onCrear} className="flex min-h-12 w-full items-center gap-3 border-t border-line px-3.5 text-left text-sm font-semibold text-primary hover:bg-primary-soft dark:text-dark">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-primary-soft"><Plus size={17} aria-hidden /></span>
          <span className="min-w-0 break-words">{nuevo ? `Agregar «${nuevo}»` : 'Agregar proveedor'}</span>
        </button>
      )}
    </div>
  );
}

function Buscador({ activos, puedeCrear, abrirYa, onElegir, onCrear }: { activos: Proveedor[]; puedeCrear: boolean; abrirYa: boolean; onElegir: (id: string) => void; onCrear: (nombre: string) => void }) {
  const [abierto, setAbierto] = useState(abrirYa);
  const [texto, setTexto] = useState('');
  const [activo, setActivo] = useState(0);
  const q = sinTildes(texto.trim());
  const lista = q ? activos.filter((p) => sinTildes(`${p.nombre} ${p.nit} ${p.contacto ?? ''}`).includes(q)) : activos.slice(0, MAX_FRECUENTES);
  const titulo = !q ? 'Proveedores frecuentes' : lista.length > 0 ? 'Resultados' : 'Ningún proveedor coincide';
  const alSalir = (e: FocusEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false); };
  const tecla = (e: KeyboardEvent) => {
    const paso = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (paso !== 0) { e.preventDefault(); setAbierto(true); setActivo((i) => Math.max(0, Math.min(lista.length - 1, i + paso))); }
    if (e.key === 'Escape') setAbierto(false);
    const elegido = lista[activo];
    if (e.key === 'Enter' && abierto && elegido) { e.preventDefault(); onElegir(elegido.id); }
  };
  return (
    <div className="flex flex-col gap-2" onBlur={alSalir} onKeyDown={tecla}>
      <Input icon={<Search size={16} aria-hidden />} placeholder="Buscar proveedor" aria-label="Buscar proveedor" value={texto} autoFocus={abrirYa} autoComplete="off"
        role="combobox" aria-expanded={abierto} aria-controls={ID_LISTA} aria-activedescendant={abierto && lista[activo] ? `${ID_LISTA}-${activo}` : undefined}
        onFocus={() => setAbierto(true)} onClick={() => setAbierto(true)} onChange={(e) => { setTexto(e.target.value); setActivo(0); setAbierto(true); }} />
      {abierto && <Lista titulo={titulo} lista={lista} activo={activo} nuevo={puedeCrear ? texto.trim() : null} onElegir={onElegir} onCrear={() => onCrear(texto.trim())} />}
    </div>
  );
}

export function SelectorProveedorRapido({ proveedores, abrirYa, onElegir, puedeCrear, recientes }: SelectorProveedorRapidoProps) {
  const [creando, setCreando] = useState<string | null>(null);
  const activos = useMemo(() => ordenarMasUsados(proveedores.data.filter((p) => !p.archivado), recientes), [proveedores.data, recientes]);
  const elegir = (id: string) => { onElegir(id); setCreando(null); };
  return (
    <section aria-label="Proveedor">
      {proveedores.isLoading && activos.length === 0
        ? <p role="status" className="text-sm text-muted">Cargando proveedores…</p>
        : <Buscador activos={activos} puedeCrear={puedeCrear} abrirYa={abrirYa} onElegir={elegir} onCrear={setCreando} />}
      {creando !== null && (
        <HojaProveedor proveedor={null} nombreInicial={creando} enviando={proveedores.enviando} onGuardar={(d) => proveedores.guardar(null, d)}
          onListo={(p) => elegir(p.id)} onCerrar={() => setCreando(null)}
          existentes={proveedores.data} textoUsar="Elegir ese" onUsarExistente={(p) => elegir(p.id)} />
      )}
    </section>
  );
}
