/**
 * ProductosYAvisos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En Confirmar, los productos plegados y todo lo que hay que
 *            revisar antes de guardar.
 *
 * POR QUÉ EXISTE: Separa el contenido de la compra de los renglones de
 *            fecha, lugar, pago y documento.
 *
 * DEPENDE DE: AvisosConfirmar.tsx, recepcion/PasosFinRecepcion.tsx
 * USADO EN:   components/erp/compras/comprar/PasoConfirmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { cn } from '@/lib/cn';
import { nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import { FilaResumen } from '../recepcion/PasosFinRecepcion';
import { AvisoAgotadosRevisar } from '../sugerencias/AvisoAgotadosRevisar';
import { AvisoCostos, AvisoLotes, AvisoRepetida } from './AvisosConfirmar';
import type { PasoConfirmarCompraProps } from './PasoConfirmarCompra';

function ListaPlegable({ forma, porId }: { forma: FormaLineas; porId: Map<string, Producto> }) {
  const [ver, setVer] = useState(false);
  const n = forma.lineas.length;
  return (
    <div className="overflow-hidden rounded-tile ring-1 ring-line">
      <button type="button" aria-expanded={ver} onClick={() => setVer((v) => !v)}
        className="flex min-h-11 w-full items-center justify-between gap-2 bg-surface px-3.5 py-2 text-sm font-semibold text-dark hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span>{n} producto{n === 1 ? '' : 's'} · {ver ? 'ocultar' : 'ver'}</span>
        <ChevronDown size={16} className={cn('text-muted transition-transform', ver && 'rotate-180')} aria-hidden />
      </button>
      {ver && (
        <ul className="divide-y divide-line border-t border-line bg-surface">
          {forma.lineas.map((l) => <FilaResumen key={l.clave} l={l} porId={porId} />)}
        </ul>
      )}
    </div>
  );
}

// Cada aviso de costo con el nombre de su producto.
function costosPorRevisar(forma: FormaLineas, porId: Map<string, Producto>) {
  return forma.lineas.flatMap((l) => {
    const textos = forma.avisos.get(l.clave) ?? [];
    const p = porId.get(l.productoId);
    return textos.length > 0 && p ? [{ nombre: nombreConSabor(p, l.varianteId), textos }] : [];
  });
}

export function ProductosYAvisos({ props, porId }: { props: PasoConfirmarCompraProps; porId: Map<string, Producto> }) {
  const { forma } = props;
  const revisar = props.onRevisar ?? props.onAtras;
  if (props.yaGuardada) return <p className="rounded-tile bg-mint-soft px-3 py-2 text-sm font-medium text-mint-dark">{props.pedido ? 'La compra ya quedó guardada. Falta registrar el pago.' : 'La mercadería ya está en el inventario. Falta registrar la compra o el pago.'}</p>;
  return (
    <>
      <ListaPlegable forma={forma} porId={porId} />
      {!props.pedido && <AvisoRepetida recientes={props.recientes} proveedor={props.proveedor} />}
      {!props.pedido && <AvisoLotes forma={forma} porId={porId} onRevisar={revisar} />}
      <AvisoAgotadosRevisar sugerencias={props.sugerencias} />
      {forma.confirmarCostos && (
        <AvisoCostos avisos={costosPorRevisar(forma, porId)} confirmado={Boolean(forma.costosOk)} resaltar={forma.marcar} onConfirmar={forma.confirmarCostos} />
      )}
      {props.onRevisar && (
        <button type="button" onClick={props.onRevisar} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary dark:text-dark lg:min-h-8">Cambiar cantidades o costos</button>
      )}
    </>
  );
}
