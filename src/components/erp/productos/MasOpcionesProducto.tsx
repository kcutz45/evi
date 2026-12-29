/**
 * MasOpcionesProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que no hace falta para crear un producto: unidad base, código
 *            interno, existencia mínima y vencimiento. Se abre con un botón.
 *
 * POR QUÉ EXISTE: El primer producto pedía demasiadas cosas a la vez
 *            (dueño, 27-dic-2026). Si uno de estos campos tiene un error, se
 *            abre solo. En peso y medicamento la unidad importa: ya va abierto.
 *
 * DEPENDE DE: ./Sugerencias.tsx, lib/catalogo.ts
 * USADO EN:   components/erp/productos/PasoQueEs.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Ayuda } from '@/components/ui/Ayuda';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import { opcionesUnidad } from '@/lib/catalogo';
import type { PasoQueEsProps } from './PasoQueEs';
import { Sugerencias } from './Sugerencias';

const AYUDA_CODIGO = [
  { titulo: 'Automático', texto: 'Deje el campo vacío y EVI asigna el siguiente número. Es lo más sencillo.' },
  { titulo: 'Propio', texto: 'Letras, números y guion, sin espacios. Por ejemplo, producto, marca y tamaño: ACE-IDE-900.' },
];

function CodigoInterno({ forma, errores, vista, sugeridas, onCambiar }: PasoQueEsProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 sm:col-span-2">
      <Input label="Código interno (opcional)" placeholder={vista.siguiente ?? 'Se asigna solo'} hint="Si lo deja vacío, se asigna solo."
        value={forma.sku} error={errores.sku} onChange={(e) => onCambiar('sku', e.target.value)} />
      {!forma.sku && <Sugerencias texto="Sugeridos:" opciones={sugeridas.codigos} onElegir={(c) => onCambiar('sku', c)} />}
      <Ayuda texto="Ayuda para crear un código" puntos={AYUDA_CODIGO} />
    </div>
  );
}

export function MasOpcionesProducto(props: PasoQueEsProps) {
  const { forma, errores, onCambiar } = props;
  const [abierto, setAbierto] = useState(false);
  const unidadImporta = forma.tipo === 'peso' || forma.tipo === 'medicamento';
  const visible = abierto || unidadImporta || Boolean(errores.sku ?? errores.minimo ?? errores.unidad);
  if (!visible) {
    return (
      <button type="button" onClick={() => setAbierto(true)}
        className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-3 text-sm font-medium text-muted hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-9">
        <ChevronDown size={16} aria-hidden /> Más opciones
      </button>
    );
  }
  return (
    <div className="grid grid-cols-1 items-start gap-3 motion-safe:animate-sube sm:grid-cols-2">
      <CampoSelect label="Unidad base" value={forma.unidad} opciones={opcionesUnidad(props.unidades, forma.tipo)}
        onChange={props.onUnidad} hint="La más pequeña que se cuenta o se pesa." />
      <Input label="Existencia mínima (opcional)" inputMode="decimal" placeholder="0" hint="Se avisará cuando baje de esta cantidad."
        value={forma.minimo} error={errores.minimo} onChange={(e) => onCambiar('minimo', e.target.value)} />
      <CodigoInterno {...props} />
      {forma.tipo !== 'medicamento' && forma.tipo !== 'servicio' && (
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium sm:col-span-2">
          <input type="checkbox" checked={forma.vence} onChange={(e) => props.onMarcar('vence', e.target.checked)} className="h-5 w-5 accent-fuerte" />
          Controla vencimiento (lote y fecha al recibir)
        </label>
      )}
    </div>
  );
}
