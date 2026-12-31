/**
 * CamposGasto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los campos que comparten registrar un gasto y crear uno fijo:
 *            monto, categoría por tipo y cuenta de origen.
 *
 * POR QUÉ EXISTE: Los dos formularios deben pedir lo mismo de la misma forma.
 *
 * DEPENDE DE: ../Segmentado.tsx, components/ui/Input.tsx, lib/gastos.ts
 * USADO EN:   ./HojaGasto.tsx, ./HojaFijo.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus } from 'lucide-react';
import { useId } from 'react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import { escribirMonto, formatCurrency } from '@/lib/formatCurrency';
import { LARGO_CATEGORIA, TEXTO_TIPO_GASTO, TIPOS_GASTO } from '@/lib/gastos';
import type { CategoriaElegida, CategoriaGasto, CuentaGasto } from '@/types/gastos';
import { Segmentado } from '../Segmentado';

const TITULO = 'text-sm font-semibold text-dark';
const opcion = (activa: boolean) => cn('min-h-11 rounded-tile px-3.5 py-1.5 text-left text-sm text-dark ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
  activa ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface ring-line hover:ring-dark');

export function CampoMontoGasto({ etiqueta, valor, onCambiar }: { etiqueta: string; valor: string; onCambiar: (v: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={TITULO}>{etiqueta}</label>
      <div className="flex items-center gap-1.5 rounded-tile bg-surface px-4 py-2.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
        <span className="text-2xl text-muted" aria-hidden>Q</span>
        <input id={id} type="text" inputMode="decimal" autoComplete="off" autoFocus={tieneMouse()} value={valor} placeholder="0.00"
          onChange={(e) => onCambiar(escribirMonto(e.target.value, valor))} className="tabular min-w-0 flex-1 bg-transparent text-3xl font-semibold tracking-tight text-dark outline-none placeholder:text-muted-soft" />
      </div>
    </div>
  );
}

interface CampoCategoriaProps {
  categorias: CategoriaGasto[];
  valor: CategoriaElegida;
  // El Cajero elige de la lista; no crea.
  puedeCrear: boolean;
  onCambiar: (c: CategoriaElegida) => void;
}

export function CampoCategoria({ categorias, valor, puedeCrear, onCambiar }: CampoCategoriaProps) {
  const lista = categorias.filter((c) => c.tipo === valor.tipo);
  const creando = valor.categoriaNueva !== null;
  return (
    <section className="flex flex-col gap-2">
      <h3 className={TITULO}>Categoría</h3>
      <Segmentado etiqueta="Tipo de gasto" valor={valor.tipo} opciones={TIPOS_GASTO.map((t) => ({ valor: t, texto: TEXTO_TIPO_GASTO[t].uno }))}
        onCambiar={(tipo) => onCambiar({ tipo, categoriaId: '', categoriaNueva: null })} />
      <div role="radiogroup" aria-label="Categoría" className="flex flex-wrap gap-2">
        {lista.map((c) => {
          const activa = !creando && valor.categoriaId === c.id;
          return <button key={c.id} type="button" role="radio" aria-checked={activa} className={opcion(activa)} onClick={() => onCambiar({ ...valor, categoriaId: c.id, categoriaNueva: null })}>{c.nombre}</button>;
        })}
        {puedeCrear && !creando && (
          <button type="button" onClick={() => onCambiar({ ...valor, categoriaId: '', categoriaNueva: '' })} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-2 text-sm font-medium text-primary hover:bg-light dark:text-dark">
            <Plus size={16} aria-hidden /> Nueva
          </button>
        )}
      </div>
      {creando && (
        <Input label="Nombre de la categoría" value={valor.categoriaNueva ?? ''} maxLength={LARGO_CATEGORIA} autoFocus autoComplete="off"
          onChange={(e) => onCambiar({ ...valor, categoriaNueva: e.target.value })} />
      )}
    </section>
  );
}

export function CampoCuenta({ cuentas, valor, onCambiar }: { cuentas: CuentaGasto[]; valor: string; onCambiar: (id: string) => void }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className={TITULO}>Cuenta de origen</h3>
      <div role="radiogroup" aria-label="Cuenta de origen" className="grid grid-cols-2 gap-2">
        {cuentas.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={valor === c.id} onClick={() => onCambiar(c.id)} className={opcion(valor === c.id)}>
            <span className="block break-words font-semibold">{c.nombre}</span>
            {c.saldo !== undefined && <span className="tabular block text-xs text-muted">Disponible {formatCurrency(c.saldo)}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}

export const AvisoCampo = ({ texto }: { texto: string | null }) => (texto
  ? <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{texto}</p> : null);
