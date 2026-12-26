/**
 * HojaEditarCombo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Crear o cambiar un combo: nombre, de qué tipo es («regalo
 *            por meta» o «precio fijo»), cuántas se pagan, cuántas van de
 *            regalo o cuánto cuesta, topes y qué productos entran.
 *
 * POR QUÉ EXISTE: docs/ERP_PUNTO_VENTA_ESTUDIO.md §15: «combo Tortrix: 6
 *            docenas pagadas y 1 de regalo, hay 18 de regalo» y «3 por
 *            Q25 para liquidar, máximo 20». Solo pinta; guarda por props.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, Input.tsx, Button.tsx, components/erp/Segmentado.tsx,
 *             ElegirPresentaciones.tsx, lib/comboBorrador.ts
 * USADO EN:   components/erp/combos/PantallaCombos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, Gift } from 'lucide-react';
import { useState } from 'react';
import { FormAlert } from '@/components/auth/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { aGuardar, alternarItem, borradorDe, fraseCombo, MAX_NOMBRE_COMBO, nombreSugerido, precioNormal, type BorradorCombo } from '@/lib/comboBorrador';
import type { Combo, ComboNuevo } from '@/lib/comboSchemas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Producto } from '@/types/catalogo';
import { Segmentado } from '../Segmentado';
import { ElegirPresentaciones } from './ElegirPresentaciones';

interface HojaEditarComboProps {
  combo: Combo | null;            // null = nuevo
  productos: Producto[];
  enviando: boolean;
  onGuardar: (c: ComboNuevo) => Promise<boolean>;
  onCerrar: () => void;
}

const MODOS = [
  { valor: 'regalo' as const, texto: 'Con regalo' },
  { valor: 'precio' as const, texto: 'Precio especial' },
];

interface ParteProps { b: BorradorCombo; nuevo: boolean; productos: Producto[]; poner: (c: Partial<BorradorCombo>) => void }

function Numero({ label, hint, valor, onCambiar }: { label: string; hint?: string; valor: string; onCambiar: (v: string) => void }) {
  return <Input label={label} hint={hint} inputMode="decimal" autoComplete="off" value={valor} onChange={(e) => onCambiar(e.target.value)} />;
}

function LoQuePaga({ b, productos, poner }: ParteProps) {
  return (
    <ElegirPresentaciones titulo="El cliente paga" rol="paga" productos={productos} elegidos={b.items} onAlternar={(i) => poner({ items: alternarItem(b, i).items })}>
      <div className="grid grid-cols-2 gap-3">
        <Numero label="Cantidad que paga" valor={b.paga} onCambiar={(paga) => poner({ paga })} />
        {b.modo === 'precio' && <Numero label="Precio del combo (Q)" valor={b.precio} onCambiar={(precio) => poner({ precio })} />}
      </div>
    </ElegirPresentaciones>
  );
}

function LoQueRegala({ b, nuevo, productos, poner }: ParteProps) {
  return (
    <ElegirPresentaciones titulo="Se lleva de regalo" rol="regalo" productos={productos} elegidos={b.items} onAlternar={(i) => poner({ items: alternarItem(b, i).items })}>
      <div className="grid grid-cols-2 gap-3">
        <Numero label="Cantidad de regalo" valor={b.regalo} onCambiar={(regalo) => poner({ regalo })} />
        {nuevo && <Numero label="Regalos disponibles" valor={b.cupo} onCambiar={(cupo) => poner({ cupo })} />}
      </div>
    </ElegirPresentaciones>
  );
}

// Lo que no hace falta para crear el combo va plegado.
function Opcional({ b, poner }: Pick<ParteProps, 'b' | 'poner'>) {
  return (
    <details className="group rounded-card ring-1 ring-line" open={Boolean(b.topeVenta || b.topeTotal) || undefined}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3.5 text-sm font-medium text-dark">
        Límites (opcional) <ChevronDown size={16} className="text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="grid grid-cols-2 gap-3 px-3.5 pb-3.5 pt-1">
        <Numero label="Combos por venta" hint="Vacío: sin límite" valor={b.topeVenta} onCambiar={(topeVenta) => poner({ topeVenta })} />
        <Numero label="Combos en total" hint="Vacío: sin límite" valor={b.topeTotal} onCambiar={(topeTotal) => poner({ topeTotal })} />
      </div>
    </details>
  );
}

function VistaPrevia({ b, nuevo, productos }: Omit<ParteProps, 'poner'>) {
  const frase = fraseCombo(b);
  if (!frase) return null;
  const normal = b.modo === 'precio' ? precioNormal(b, productos) : null;
  const ahorro = normal === null ? 0 : normal - Number(b.precio);
  const sinRegalos = nuevo && b.modo === 'regalo' && !(Number(b.cupo) > 0);
  return (
    <div role="status" className="flex items-center gap-3 rounded-card bg-primary-soft px-3.5 py-3">
      <Gift size={18} className="flex-none text-primary dark:text-dark" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-dark">{frase}</p>
        {normal !== null && <p className="tabular text-xs text-muted">Precio normal {formatCurrency(normal)}{ahorro > 0 ? ` · Ahorra ${formatCurrency(ahorro)}` : ''}</p>}
        {sinRegalos && <p className="text-xs font-medium text-gold-ink">Sin regalos disponibles, el combo no aparecerá en la venta.</p>}
      </div>
    </div>
  );
}

export function HojaEditarCombo({ combo, productos, enviando, onGuardar, onCerrar }: HojaEditarComboProps) {
  const [b, setB] = useState<BorradorCombo>(() => borradorDe(combo));
  const [error, setError] = useState<string | null>(null);
  const poner = (c: Partial<BorradorCombo>) => { setError(null); setB((x) => ({ ...x, ...c })); };
  const guardar = async () => {
    const r = aGuardar(b);
    if ('error' in r) return setError(r.error);
    if (await onGuardar(r.combo)) onCerrar();
  };
  const partes = { b, nuevo: !combo, productos, poner };
  return (
    <Hoja lateral titulo={combo ? `Editar ${combo.nombre}` : 'Nuevo combo'} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Segmentado etiqueta="Tipo de combo" opciones={MODOS} valor={b.modo} onCambiar={(modo) => poner({ modo })} />
      <LoQuePaga {...partes} />
      {b.modo === 'regalo' && <LoQueRegala {...partes} />}
      <Input label="Nombre (opcional)" placeholder={nombreSugerido(b) || 'Ej. Combo Tortrix'} maxLength={MAX_NOMBRE_COMBO} value={b.nombre} onChange={(e) => poner({ nombre: e.target.value })} />
      <Opcional b={b} poner={poner} />
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-auto flex flex-col gap-3 border-t border-line bg-surface px-5 py-3.5 md:-mx-6 md:px-6">
        <VistaPrevia {...partes} />
        <FormAlert message={error} />
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : combo ? 'Guardar cambios' : 'Crear combo'}</Button>
      </div>
    </Hoja>
  );
}
