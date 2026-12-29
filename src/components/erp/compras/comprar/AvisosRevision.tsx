/**
 * AvisosRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que conviene revisar antes de guardar: entrega repetida, lotes, agotados sin pedir y costos.
 *
 * POR QUÉ EXISTE: Se separa de las tarjetas: solo aparece cuando hay algo que atender.
 *
 * DEPENDE DE: AvisosConfirmar, AvisoAgotadosRevisar
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
import type { FormaLineas } from '@/hooks/useRecepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import { AvisoAgotadosRevisar } from '../sugerencias/AvisoAgotadosRevisar';
import { AvisoCostos, AvisoLotes, AvisoRepetida } from './AvisosConfirmar';
import type { PasoConfirmarCompraProps } from './PasoConfirmarCompra';

// Cada aviso de costo con el nombre de su producto.
function costosPorRevisar(forma: FormaLineas, porId: Map<string, Producto>) {
  return forma.lineas.flatMap((l) => {
    const textos = forma.avisos.get(l.clave) ?? [];
    const p = porId.get(l.productoId);
    return textos.length > 0 && p ? [{ nombre: nombreConSabor(p, l.varianteId), textos }] : [];
  });
}

export function AvisosRevision({ props, porId }: { props: PasoConfirmarCompraProps; porId: Map<string, Producto> }) {
  const { forma } = props;
  if (props.yaGuardada) return null;
  return (
    <>
      {forma.confirmarCostos && (
        <AvisoCostos avisos={costosPorRevisar(forma, porId)} confirmado={Boolean(forma.costosOk)} resaltar={forma.marcar} onConfirmar={forma.confirmarCostos} />
      )}
      {!props.pedido && <AvisoRepetida recientes={props.recientes} proveedor={props.proveedor} />}
      {!props.pedido && <AvisoLotes forma={forma} porId={porId} onRevisar={props.onRevisar ?? props.onAtras} />}
      <AvisoAgotadosRevisar sugerencias={props.sugerencias} />
    </>
  );
}
