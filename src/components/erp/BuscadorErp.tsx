/**
 * BuscadorErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscador global del ERP (Ctrl+K): una sola caja que
 *            encuentra productos, clientes, proveedores, pantallas y
 *            acciones de crear, con filtros y manejo con el teclado.
 *
 * POR QUÉ EXISTE: Para llegar a cualquier cosa sin conocer el menú,
 *            como el buscador de Alegra (docs/ALEGRA_ESTUDIO.md §3.3).
 *            Vacío, muestra lo que más se crea y las pantallas.
 *
 * DEPENDE DE: hooks/useBuscadorErp.ts, useBuscadorAbierto.ts, useEleccionConFlechas.ts,
 *             lib/buscadorErp.ts, components/ui/MarcoHoja.tsx
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { MarcoHoja } from '@/components/ui/MarcoHoja';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useBuscadorAbierto } from '@/hooks/useBuscadorAbierto';
import { useBuscadorErp } from '@/hooks/useBuscadorErp';
import { useEleccionConFlechas } from '@/hooks/useEleccionConFlechas';
import { ACCIONES_CREAR, FILTROS_BUSCADOR, buscarEnErp, type FiltroBuscador, type ResultadoBusqueda } from '@/lib/buscadorErp';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import { gruposVisibles } from './gruposNavErp';
import { ResultadosBuscadorErp, idResultado } from './ResultadosBuscadorErp';

const ID_LISTA = 'buscador-erp-resultados';

// Pantallas y acciones que el rol puede abrir (las demás no se ofrecen).
function opcionesDelRol(puede: (href: string) => boolean): ResultadoBusqueda[] {
  const pantallas = gruposVisibles(puede).flatMap((e) =>
    (e.hijos ?? (e.href ? [{ href: e.href, label: e.label }] : [])).map((h) => ({
      id: `pantalla-${h.href}`, tipo: 'pantalla' as const, titulo: h.label, href: h.href,
      detalle: e.hijos ? e.label : 'Pantalla', claves: e.label,
    })),
  );
  return [...ACCIONES_CREAR.filter((a) => puede(a.href)), ...pantallas];
}

function Estado({ texto }: { texto: string }) {
  return <p className="px-3 py-6 text-center text-sm text-muted">{texto}</p>;
}

function Filtros({ filtro, onCambiar }: { filtro: FiltroBuscador; onCambiar: (f: FiltroBuscador) => void }) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {FILTROS_BUSCADOR.map((f) => (
        <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => onCambiar(f.id)}
          className={cn('flex-none rounded-full px-3.5 py-1.5 text-xs font-medium ring-1',
            filtro === f.id ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line')}>
          {f.label}
        </button>
      ))}
    </div>
  );
}

function Ventana({ companyId, onCerrar }: { companyId: string; onCerrar: () => void }) {
  const router = useRouter();
  const datos = useBuscadorErp(companyId);
  const puede = useAccesoErp();
  const opciones = useMemo(() => opcionesDelRol(puede), [puede]);
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<FiltroBuscador>('todos');
  const resultados = useMemo(() => buscarEnErp([...opciones, ...datos.data], texto, filtro), [opciones, datos.data, texto, filtro]);
  // Primero navegar y después cerrar: si la ventana se desmonta antes, el cambio de pantalla se pierde.
  const ir = (r: ResultadoBusqueda) => {
    router.push(r.href);
    onCerrar();
  };
  const { elegido, setElegido, actual, alTeclear } = useEleccionConFlechas({ lista: resultados, clave: `${texto}|${filtro}`, idDe: idResultado, onAbrir: ir });
  const vacio = datos.isLoading && texto ? 'Buscando en sus datos…' : `No encontramos «${texto}». Intente con otra palabra.`;

  return (
    <MarcoHoja onCerrar={onCerrar} etiqueta="Buscador" clasePanel="max-h-[85%] md:max-w-xl">
      <div className="flex items-center gap-2 rounded-tile bg-light px-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
        <Search size={17} className="flex-none text-muted" aria-hidden />
        <input autoFocus={tieneMouse()} type="search" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={alTeclear}
          placeholder="Busque un producto, cliente o pantalla" autoComplete="off" aria-label="Buscar en el ERP"
          role="combobox" aria-expanded aria-controls={ID_LISTA} aria-activedescendant={actual ? idResultado(actual) : undefined}
          className="h-12 min-w-0 flex-1 bg-transparent text-base text-dark outline-none placeholder:text-muted" />
      </div>
      <div className="mt-3"><Filtros filtro={filtro} onCambiar={setFiltro} /></div>
      {datos.error && <p role="alert" className="mt-2 px-3 text-xs text-muted">No fue posible traer sus productos y contactos; las pantallas sí se buscan.</p>}
      <div className="mt-1 min-h-40">
        {resultados.length > 0
          ? <ResultadosBuscadorErp idLista={ID_LISTA} resultados={resultados} elegido={elegido} onElegir={setElegido} onIr={ir} />
          : <Estado texto={vacio} />}
      </div>
      <p className="mt-3 hidden gap-4 border-t border-line pt-3 text-xs text-muted lg:flex">
        <span>↑ ↓ moverse</span><span>Enter abrir</span><span>Esc cerrar</span><span className="ml-auto">Ctrl K desde cualquier pantalla</span>
      </p>
    </MarcoHoja>
  );
}

export function BuscadorErp({ companyId }: { companyId: string }) {
  const { abierto, cerrar } = useBuscadorAbierto();
  if (!abierto) return null;
  return <Ventana companyId={companyId} onCerrar={cerrar} />;
}
