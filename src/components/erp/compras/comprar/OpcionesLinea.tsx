/**
 * OpcionesLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que no se toca en cada compra: lote, bonificación, otra presentación, cotizar después y quitar.
 *
 * POR QUÉ EXISTE: A la vista en todos los productos tapaba lo importante (dueño, 29-dic-2026): sale solo al abrir «Opciones».
 *
 * DEPENDE DE: BonificacionesLinea, CamposLote, GrupoCarrito, CotizarLinea
 * USADO EN:   LineaTicketCompra
 * ---------------------------------------------------------------
 */
'use client';

import { Trash2 } from 'lucide-react';
import type { Cotizar } from '@/hooks/useCotizar';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { BonificacionesLinea } from '../recepcion/BonificacionesLinea';
import { CamposLote } from '../recepcion/CamposLote';
import { useAlPedir } from '../recepcion/modoLineas';
import { BotonCotizar } from './CotizarLinea';
import { OtrasPresentaciones } from './GrupoCarrito';

interface OpcionesLineaProps {
  linea: LineaRecepcion;
  lineas: LineaRecepcion[];
  producto: Producto;
  productos: Producto[];
  forma: FormaLineas;
  cotizar: Cotizar;
}

export function OpcionesLinea({ linea: l, lineas, producto, productos, forma, cotizar }: OpcionesLineaProps) {
  const pedir = useAlPedir();
  // Cotizar y agregar presentación son del mismo sabor que este renglón.
  const suyas = lineas.filter((x) => x.varianteId === l.varianteId);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-line pt-2 [&>div]:ml-0">
      {producto.vence && !pedir && <CamposLote lote={l.lote} vence={l.vence} onCambiar={(c) => forma.cambiar(l.clave, c)} />}
      <BonificacionesLinea linea={l} producto={producto} productos={productos}
        onAgregar={(p, pres, sabor) => forma.agregarBonificacion(l.clave, p, pres, sabor)}
        onCambiar={(b, c) => forma.cambiarBonificacion(l.clave, b, c)} onQuitar={(b) => forma.quitarBonificacion(l.clave, b)} />
      <OtrasPresentaciones producto={producto} lineas={suyas} forma={forma} />
      <BotonCotizar cotizar={cotizar} lineas={suyas} producto={producto} />
      <button type="button" onClick={() => forma.quitar(l.clave)} aria-label={`Quitar ${nombreConSabor(producto, l.varianteId)}`}
        className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-muted hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8">
        <Trash2 size={14} aria-hidden /> Quitar
      </button>
    </div>
  );
}
