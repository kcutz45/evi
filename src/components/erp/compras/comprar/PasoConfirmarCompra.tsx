/**
 * PasoConfirmarCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 2 de la compra: tarjetas con lo elegido, los productos y, al lado, el resumen en dinero.
 *
 * POR QUÉ EXISTE: Antes de guardar se debe entender qué se compra, cuánto se paga hoy y cuánto queda (dueño, 29-dic-2026).
 *
 * DEPENDE DE: ./TarjetasCompra.tsx, ./EditorPagoConfirmar.tsx,
 *             ../recepcion/PasosFinRecepcion.tsx,
 *             ../sugerencias/AvisoAgotadosRevisar.tsx
 * USADO EN:   app/(erp)/compras/{directa,recibir,pedidos/nuevo}/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import type { FormaLineas } from '@/hooks/useRecepcion';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import type { Proveedor, Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { AvisosRevision } from './AvisosRevision';
import { BotonDespues, type GuardarDespues } from './BotonDespues';
import { CompraAMedias, ErrorGuardar } from './CompraAMedias';
import { RenglonesPedido, type DatosPedidoConfirmar } from './RenglonesPedido';
import { ProductosRevision } from './ProductosRevision';
import { PieRevision, ResumenRevision } from './ResumenRevision';
import { TarjetaDocumento, TarjetaPago, TarjetaRecepcion } from './TarjetasCompra';

type EditorAbierto = 'fecha' | 'visitador' | 'fechaPago' | 'ubicacion' | 'pago' | 'documento' | null;

const RETARDO_DOBLE_CLIC_MS = 300;

export interface PasoConfirmarCompraProps {
  datos: DatosInventario;
  forma: FormaLineas & { falta: string | null; costosOk?: boolean; confirmarCostos?: (ok: boolean) => void };
  proveedor: Proveedor | undefined;
  /** Solo en compra / recibir. */
  ubicacionId?: string;
  onUbicacion?: (id: string) => void;
  /** Quien tiene la sesión: la base lo guarda como quien recibió. */
  recibe?: string;
  /** Solo cuando la persona puede registrar compra y pago (null para Bodeguero). */
  compra?: FormaCompraDirecta | null;
  /** En pedido y en compra en ruta: cuándo llega. */
  pedido?: DatosPedidoConfirmar;
  sugerencias?: SugerenciasProveedor;
  /** Entregas de hoy: avisa si parece repetida. */
  recientes?: Recepcion[];
  /** La mercadería ya entró y falta la compra o el pago: solo se reintenta. */
  yaGuardada?: boolean;
  /** «Llegó todo»: pasa a Armar con los mismos productos. */
  onRevisar?: () => void;
  textoGuardar: string;
  /** Por qué no se pudo guardar. */
  error?: string | null;
  enviando: boolean;
  onGuardar: () => void;
  onAtras?: () => void;
  /** Solo en pedido: dejarlo a medias. */
  despues?: GuardarDespues;
}

function Tarjetas({ props }: { props: PasoConfirmarCompraProps }) {
  const { compra, onUbicacion } = props;
  const [abierto, setAbierto] = useState<EditorAbierto>(null);
  const alternar = (k: Exclude<EditorAbierto, null>) => setAbierto((a) => (a === k ? null : k));
  const plegable = (k: Exclude<EditorAbierto, null>) => ({ abierto: abierto === k, onAlternar: () => alternar(k) });
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3">
      {props.pedido && !props.yaGuardada && (
        <RenglonesPedido pedido={props.pedido} proveedor={props.proveedor} recibe={!onUbicacion ? props.recibe : undefined} abierto={abierto} onAlternar={alternar} />
      )}
      {onUbicacion && !props.yaGuardada && (
        <TarjetaRecepcion ubicaciones={props.datos.ubicaciones} valor={props.ubicacionId ?? ''} recibe={props.recibe}
          onElegir={(id) => { onUbicacion(id); setAbierto(null); }} {...plegable('ubicacion')} />
      )}
      {compra && <TarjetaPago c={compra} proveedor={props.proveedor} {...plegable('pago')} />}
      {compra && !compra.faltaSoloPago && <TarjetaDocumento c={compra} {...plegable('documento')} />}
    </div>
  );
}

export function PasoConfirmarCompra(props: PasoConfirmarCompraProps) {
  const { forma, compra } = props;
  const montado = useRef(Date.now());
  const errorRef = useRef<HTMLParagraphElement>(null);
  const porId = new Map(props.datos.productos.map((p) => [p.id, p]));
  const errorTexto = (forma.marcar ? forma.falta : null) ?? (compra?.marcar ? compra.falta : null);
  useEffect(() => {
    if (errorTexto) errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [errorTexto]);
  const guardarSeguro = () => {
    if (Date.now() - montado.current < RETARDO_DOBLE_CLIC_MS) return;
    props.onGuardar();
  };
  const pie = { total: compra ? compra.montos.total : forma.total, textoGuardar: props.textoGuardar, enviando: props.enviando, onGuardar: guardarSeguro, onAtras: props.yaGuardada ? undefined : props.onAtras };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 pb-24 lg:grid-cols-[minmax(0,1fr)_22rem] lg:pb-0 2xl:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="flex min-w-0 flex-col gap-3">
        {props.yaGuardada && compra && <CompraAMedias enRuta={Boolean(props.pedido)} faltaSoloPago={compra.faltaSoloPago} error={props.enviando ? null : props.error ?? null} />}
        {!props.yaGuardada && !props.enviando && props.error && <ErrorGuardar error={props.error} />}
        {errorTexto && <p ref={errorRef} role="alert" className="rounded-tile bg-gold-soft px-3.5 py-3 text-sm font-semibold text-gold-ink">{errorTexto}</p>}
        <Tarjetas props={props} />
        <AvisosRevision props={props} porId={porId} />
        <ProductosRevision lineas={forma.lineas} porId={porId} onEditar={props.onRevisar ?? props.onAtras} />
        {props.despues && <BotonDespues despues={props.despues} />}
      </div>
      <ResumenRevision titulo={props.pedido && !compra ? 'Resumen del pedido' : 'Resumen de la compra'} proveedor={props.proveedor?.nombre} productos={forma.total} compra={compra} {...pie} />
      <PieRevision {...pie} />
    </div>
  );
}
