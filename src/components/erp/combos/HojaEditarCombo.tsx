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

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { aGuardar, alternarItem, borradorDe, type BorradorCombo } from '@/lib/comboBorrador';
import type { Combo, ComboNuevo } from '@/lib/comboSchemas';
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
  { valor: 'precio' as const, texto: 'Precio fijo' },
];

function Numero({ label, hint, valor, onCambiar }: { label: string; hint?: string; valor: string; onCambiar: (v: string) => void }) {
  return <Input label={label} hint={hint} inputMode="decimal" autoComplete="off" value={valor} onChange={(e) => onCambiar(e.target.value)} />;
}

function Cantidades({ b, nuevo, poner }: { b: BorradorCombo; nuevo: boolean; poner: (c: Partial<BorradorCombo>) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
      <Numero label="Se pagan" hint="docenas, bolsas…" valor={b.paga} onCambiar={(paga) => poner({ paga })} />
      {b.modo === 'regalo'
        ? <Numero label="De regalo" valor={b.regalo} onCambiar={(regalo) => poner({ regalo })} />
        : <Numero label="Precio del combo (Q)" valor={b.precio} onCambiar={(precio) => poner({ precio })} />}
      {b.modo === 'regalo' && nuevo && (
        <Numero label="Regalos que hay" hint="lo que bonificó la empresa" valor={b.cupo} onCambiar={(cupo) => poner({ cupo })} />
      )}
      <Numero label="Máximo por venta" hint="vacío = sin tope" valor={b.topeVenta} onCambiar={(topeVenta) => poner({ topeVenta })} />
      <Numero label="Máximo en total" hint="combos; vacío = sin tope" valor={b.topeTotal} onCambiar={(topeTotal) => poner({ topeTotal })} />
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
  const ayuda = b.modo === 'regalo'
    ? 'El cliente arma lo que paga a precio normal y escoge su regalo. Cuando se acaban los regalos, el combo deja de salir.'
    : 'Un precio fijo por todo el combo, aunque sea a pérdida (para liquidar). Coloque un tope para no vender de más.';
  return (
    <Hoja amplia titulo={combo ? `Cambiar ${combo.nombre}` : 'Nuevo combo'} subtitulo={ayuda} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Input label="Nombre" placeholder="Combo Tortrix" maxLength={60} value={b.nombre} onChange={(e) => poner({ nombre: e.target.value })} />
      <Segmentado etiqueta="Tipo de combo" opciones={MODOS} valor={b.modo} onCambiar={(modo) => poner({ modo })} />
      <Cantidades b={b} nuevo={!combo} poner={poner} />
      <ElegirPresentaciones titulo="Qué se paga" rol="paga" productos={productos} elegidos={b.items} onAlternar={(i) => poner({ items: alternarItem(b, i).items })} />
      {b.modo === 'regalo' && (
        <ElegirPresentaciones titulo="Qué va de regalo" rol="regalo" productos={productos} elegidos={b.items} onAlternar={(i) => poner({ items: alternarItem(b, i).items })} />
      )}
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex items-center justify-end gap-3 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={enviando}>{combo ? 'Guardar' : 'Crear combo'}</Button>
      </div>
    </Hoja>
  );
}
