/**
 * FilaMovimiento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una línea de ajuste, merma o traslado: producto,
 *            presentación, cuántas y cuánto hay. En ajustes, si sobra o
 *            falta; al sacar un producto que vence, de qué lote; al
 *            meter, costo (opcional), lote y fecha.
 *
 * POR QUÉ EXISTE: La base no saca lotes vencidos por su cuenta: para
 *            botar lo vencido hay que decir qué lote. Mostrar "hay X"
 *            junto a la cantidad evita el error de "no alcanza". En un
 *            ajuste por conteo se escribe lo contado y se ve la diferencia.
 *
 * USADO EN:   components/erp/inventario/movimiento/PasoProductos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { hoyGT } from '@/lib/dates';
import { enPlural } from '@/lib/catalogo';
import { diferenciaConteo } from '@/lib/conteoInventario';
import { conBase, nombreBase } from '@/lib/inventario';
import { saleDeOrigen } from '@/lib/movimientoInventario';
import type { Producto } from '@/types/catalogo';
import type { LineaMovimiento, LoteExistencia, TipoMovimiento } from '@/types/inventario';
import { CampoSabor } from '../../compras/recepcion/SelectorSabor';
import { CAMPO, Campo } from '../CampoFila';

interface FilaMovimientoProps {
  tipo: TipoMovimiento;
  linea: LineaMovimiento;
  // La línea como se guarda (en un conteo, ya como sobra o falta).
  efectiva: LineaMovimiento;
  conteo: boolean;
  producto: Producto;
  // Lo que hay del producto en el origen (unidad base) y sus lotes ahí.
  hay: number;
  nombreOrigen: string;
  lotes: LoteExistencia[];
  falta: string | null;
  onCambiar: (cambio: Partial<LineaMovimiento>) => void;
  onQuitar: () => void;
}

type Cambio = Pick<FilaMovimientoProps, 'linea' | 'onCambiar'>;

function Direccion({ linea, onCambiar }: Cambio) {
  const opciones = [['salida', 'Faltante (egreso)'], ['entrada', 'Sobrante (ingreso)']] as const;
  return (
    <div className="flex gap-2" role="group" aria-label="Tipo de diferencia">
      {opciones.map(([valor, texto]) => (
        <button key={valor} type="button" aria-pressed={linea.direccion === valor} onClick={() => onCambiar({ direccion: valor })}
          className={cn('min-h-11 rounded-tile px-3 text-xs font-medium ring-1 lg:h-9 lg:min-h-0',
            linea.direccion === valor ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
          {texto}
        </button>
      ))}
    </div>
  );
}

function ElegirLote({ linea, onCambiar, lotes }: Cambio & { lotes: LoteExistencia[] }) {
  const hoy = hoyGT();
  return (
    <Campo etiqueta="Lote de salida" className="col-span-2">
      <select value={linea.loteId} onChange={(e) => onCambiar({ loteId: e.target.value })} className={CAMPO}>
        <option value="">El que vence primero (sin vencidos)</option>
        {lotes.map((l) => (
          <option key={l.id} value={l.id}>
            {l.codigo} · {l.vence ? `vence ${l.vence.split('-').reverse().join('/')}` : 'sin fecha'} · hay {l.cantidad}
            {l.vence && l.vence < hoy ? ' (VENCIDO)' : ''}{l.bloqueado ? ' (bloqueado)' : ''}
          </option>
        ))}
      </select>
    </Campo>
  );
}

function DatosEntrada({ linea, onCambiar, producto, presentacionId }: Cambio & { producto: Producto; presentacionId: string }) {
  const pres = producto.presentaciones.find((p) => p.id === presentacionId);
  return (
    <>
      <Campo etiqueta={`Costo por ${pres?.nombre.toLowerCase() ?? 'unidad'}`}>
        <input inputMode="decimal" value={linea.costo} onChange={(e) => onCambiar({ costo: e.target.value })} placeholder="El promedio" className={CAMPO} />
      </Campo>
      {producto.vence && (
        <>
          <Campo etiqueta="Lote"><input value={linea.lote} onChange={(e) => onCambiar({ lote: e.target.value })} placeholder="Ej. L2412" className={CAMPO} /></Campo>
          <Campo etiqueta="Vence"><input type="date" value={linea.vence} onChange={(e) => onCambiar({ vence: e.target.value })} className={CAMPO} /></Campo>
        </>
      )}
    </>
  );
}

// "Contaste 13: faltan 2 bolsas para cuadrar con EVI."
function Diferencia({ linea, producto, hay }: { linea: LineaMovimiento; producto: Producto; hay: number }) {
  const dif = diferenciaConteo(linea, producto, hay);
  if (dif === null || dif === 0) return null;
  const n = Math.abs(dif);
  const unidad = enPlural(n, nombreBase(producto).toLowerCase());
  return (
    <p className={cn('text-sm font-semibold', dif > 0 ? 'text-mint-dark' : 'text-gold-dark')}>
      {dif > 0 ? `${n === 1 ? 'Sobra' : 'Sobran'} ${n} ${unidad}: ${n === 1 ? 'entra' : 'entran'} al inventario.`
        : `${n === 1 ? 'Falta' : 'Faltan'} ${n} ${unidad}: ${n === 1 ? 'sale' : 'salen'} del inventario.`}
    </p>
  );
}

export function FilaMovimiento(props: FilaMovimientoProps) {
  const { tipo, linea, producto, onCambiar, conteo } = props;
  const sale = saleDeOrigen(tipo, props.efectiva);
  const contado = conteo && props.efectiva.cantidad !== '';
  return (
    <li className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold">{producto.nombre}</p>
          <p className="text-xs font-medium text-muted">{conteo ? 'EVI dice que en' : 'En'} {props.nombreOrigen} hay {conBase(props.hay, producto)}</p>
        </div>
        <button type="button" onClick={props.onQuitar} aria-label={`Quitar ${producto.nombre}`}
          className="grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-line hover:text-dark lg:size-9"><X size={18} aria-hidden /></button>
      </div>
      {tipo === 'ajuste' && !conteo && <Direccion linea={linea} onCambiar={onCambiar} />}
      <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <Campo etiqueta="Presentación">
          <select value={linea.presentacionId} onChange={(e) => onCambiar({ presentacionId: e.target.value })} className={CAMPO}>
            {producto.presentaciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.factor > 1 ? ` (${p.factor})` : ''}</option>)}
          </select>
        </Campo>
        <CampoSabor producto={producto} valor={linea.varianteId} onCambiar={(varianteId) => onCambiar({ varianteId })} />
        <Campo etiqueta={conteo ? 'Cantidad contada' : sale ? 'Cantidad de salida' : 'Cantidad de ingreso'}>
          <input inputMode="decimal" value={linea.cantidad} onChange={(e) => onCambiar({ cantidad: e.target.value })} placeholder="0" className={CAMPO} />
        </Campo>
        {sale && producto.vence && (!conteo || contado) && <ElegirLote linea={linea} onCambiar={onCambiar} lotes={props.lotes} />}
        {!sale && (!conteo || contado) && <DatosEntrada linea={linea} onCambiar={onCambiar} producto={producto} presentacionId={props.efectiva.presentacionId} />}
      </div>
      {conteo && <Diferencia linea={linea} producto={producto} hay={props.hay} />}
      {props.falta && <p className="text-xs font-medium text-gold-dark">{props.falta}</p>}
    </li>
  );
}
