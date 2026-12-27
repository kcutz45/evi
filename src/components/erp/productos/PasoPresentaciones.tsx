/**
 * PasoPresentaciones.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 2 de "Nuevo producto": cómo viene (Unidad, Caja 24,
 *            Fardo…), cuántas unidades base trae cada una y su código de
 *            barras (se puede escanear directo en el campo).
 *
 * POR QUÉ EXISTE: Una caja y su unidad son el mismo producto con
 *            distinto factor; así el inventario se lleva en unidades y
 *            se vende en lo que pida el cliente.
 *
 * USADO EN:   components/erp/productos/AsistenteProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Barcode, Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Ayuda } from '@/components/ui/Ayuda';
import { useEjemplos } from '@/hooks/useEjemplos';
import type { CampoFila } from '@/hooks/useFormaProducto';
import { enPlural } from '@/lib/catalogo';
import { MAX_PRESENTACIONES } from '@/lib/constants';
import type { TipoProducto } from '@/types/catalogo';
import type { Errores, FilaPresentacion } from '@/lib/productoSchema';
import { SeccionErp } from '../SeccionErp';
import { enCascada } from '../movimiento';

interface PasoPresentacionesProps {
  tipo: TipoProducto | '' | null;
  filas: FilaPresentacion[];
  errores: Errores;
  unidad: string;
  onCambiar: (clave: string, campo: CampoFila, valor: string) => void;
  onAgregar: () => void;
  onQuitar: (clave: string) => void;
}

const AYUDA = [
  { titulo: 'Presentación', texto: 'Cada forma en que vende o compra el producto: unidad, caja, fardo, docena.' },
  { titulo: 'Trae', texto: 'Cuántas unidades contiene. Una caja con 12 frascos trae 12; la unidad suelta trae 1.' },
  { titulo: 'Código de barras', texto: 'Escanéelo del empaque. Si no tiene, puede dejarlo vacío y agregarlo después.' },
];

function ayudaFactor(fila: FilaPresentacion, unidad: string): string {
  const n = Number(fila.factor.replace(/,/g, ''));
  if (!(n > 0) || !fila.nombre.trim()) return '';
  return `1 ${fila.nombre.trim()} = ${n} ${enPlural(n, unidad)}`;
}

function Fila({ tipo, fila, errores, unidad, puedeQuitar, indice, ...acciones }: Omit<PasoPresentacionesProps, 'filas' | 'onAgregar'>
  & { fila: FilaPresentacion; puedeQuitar: boolean; indice: number }) {
  const ejemplo = useEjemplos(tipo).producto;
  const e = (c: string) => errores[`${fila.clave}.${c}`];
  return (
    <li className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3 rounded-tile bg-light p-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1.6fr)_auto] ${enCascada(indice)}`}>
      <Input label="Presentación" placeholder={`Ej. ${ejemplo.presentacion}`} maxLength={40} value={fila.nombre} error={e('nombre')}
        onChange={(ev) => acciones.onCambiar(fila.clave, 'nombre', ev.target.value)} />
      <Input label="Trae" inputMode="decimal" placeholder={`Ej. ${ejemplo.trae}`} value={fila.factor} error={e('factor')}
        hint={ayudaFactor(fila, unidad)} onChange={(ev) => acciones.onCambiar(fila.clave, 'factor', ev.target.value)} />
      <div className="col-span-2 md:col-span-1">
        <Input label="Código de barras" placeholder="Escanee o ingrese" icon={<Barcode size={16} aria-hidden />}
          value={fila.codigo} error={e('codigo')} onChange={(ev) => acciones.onCambiar(fila.clave, 'codigo', ev.target.value)} />
      </div>
      <button type="button" onClick={() => acciones.onQuitar(fila.clave)} disabled={!puedeQuitar}
        aria-label={`Quitar ${fila.nombre || 'presentación'}`}
        className="col-span-2 inline-flex h-11 items-center justify-center gap-2 justify-self-end rounded-tile px-3 text-xs font-medium text-muted hover:bg-surface hover:text-dark disabled:hidden md:col-span-1 md:mt-7 lg:h-11 md:w-11 md:px-0">
        <Trash2 size={17} aria-hidden /><span className="md:hidden">Quitar</span>
      </button>
    </li>
  );
}

export function PasoPresentaciones({ tipo, filas, errores, unidad, onCambiar, onAgregar, onQuitar }: PasoPresentacionesProps) {
  return (
    <SeccionErp Icon={Barcode} titulo="Presentaciones y códigos"
      ayuda={`El inventario se cuenta en ${enPlural(2, unidad)}. Cada presentación dice cuántas trae.`}>
      <Ayuda puntos={AYUDA} />
      <ul className="flex flex-col gap-2">
        {filas.map((f, i) => (
          <Fila key={f.clave} tipo={tipo} fila={f} indice={i} errores={errores} unidad={unidad} puedeQuitar={filas.length > 1}
            onCambiar={onCambiar} onQuitar={onQuitar} />
        ))}
      </ul>
      {errores.filas && <p className="text-xs font-medium text-gold-dark">{errores.filas}</p>}
      {filas.length < MAX_PRESENTACIONES && (
        <button type="button" onClick={onAgregar}
          className="inline-flex items-center gap-2 self-start rounded-tile px-3 py-2 text-sm font-semibold text-dark ring-1 ring-line hover:bg-light">
          <Plus size={16} aria-hidden /> Agregar presentación
        </button>
      )}
    </SeccionErp>
  );
}
