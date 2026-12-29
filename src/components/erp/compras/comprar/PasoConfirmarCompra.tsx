/**
 * PasoConfirmarCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 2 «Confirmar» compacto para Comprar (ahora o pedido) y
 *            «Llegó todo»: renglones tocables con lo ya puesto, lista
 *            de productos plegada en 1 línea, total grande y un solo
 *            botón de guardar.
 *
 * POR QUÉ EXISTE: Ronda 19 (Puntos 99 y 100): en celular debe caber en
 *            una sola pantalla sin desplazarse mientras la lista está
 *            plegada.
 *
 * DEPENDE DE: ./RenglonConfirmar.tsx, ./EditorPagoConfirmar.tsx,
 *             ../recepcion/PasosFinRecepcion.tsx,
 *             ../sugerencias/AvisoAgotadosRevisar.tsx
 * USADO EN:   app/(erp)/compras/{directa,recibir,pedidos/nuevo}/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import type { FormaLineas } from '@/hooks/useRecepcion';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { textoDia } from '@/lib/calendarioPedidos';
import { avisoSaldo, pagoDeHoy } from '@/lib/compraDirecta';
import { TEXTO_TIPO } from '@/lib/facturas';
import { formatCurrency } from '@/lib/formatCurrency';
import { claseDe } from '@/lib/cuentasDinero';
import { RUTA_BANCOS, RUTA_CUENTAS_DINERO } from '@/lib/routes';
import type { Proveedor, Recepcion } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import { EditorDocumento, EditorFechaPedido, EditorPago, EditorUbicacion } from './EditorPagoConfirmar';
import { ProductosYAvisos } from './ProductosYAvisos';
import { RenglonConfirmar } from './RenglonConfirmar';

type EditorAbierto = 'fecha' | 'ubicacion' | 'pago' | 'documento' | null;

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
  pedido?: { llega: string; notas: string; onFecha: (f: string) => void; onNotas: (n: string) => void };
  sugerencias?: SugerenciasProveedor;
  /** Entregas de hoy: avisa si parece repetida. */
  recientes?: Recepcion[];
  /** La mercadería ya entró y falta la compra o el pago: solo se reintenta. */
  yaGuardada?: boolean;
  /** «Llegó todo»: pasa a Armar con los mismos productos. */
  onRevisar?: () => void;
  textoGuardar: string;
  enviando: boolean;
  onGuardar: () => void;
  onAtras?: () => void;
}

function resumenPago(c: FormaCompraDirecta, proveedor: Proveedor | undefined): string {
  const cuenta = c.cuentas.data.find((x) => x.id === c.pago.cuentaId)?.nombre;
  if (c.doc.modalidad === 'credito') {
    const dias = proveedor?.diasCredito ?? 0;
    return dias > 0 ? `Crédito, ${dias} días` : 'Crédito';
  }
  if (c.doc.modalidad === 'parcial') {
    const hoy = pagoDeHoy(c.doc, c.montos.total);
    return `Parcial, ${formatCurrency(hoy)}${cuenta ? ` · ${cuenta}` : ''}`;
  }
  return `Pagado completamente${cuenta ? ` · ${cuenta}` : ''}`;
}

function AvisoSaldo({ c }: { c: FormaCompraDirecta }) {
  const cuenta = c.cuentas.data.find((x) => x.id === c.pago.cuentaId);
  const aviso = avisoSaldo(cuenta, pagoDeHoy(c.doc, c.montos.total));
  if (!aviso) return null;
  return (
    <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">
      {aviso} <Link href={cuenta && claseDe(cuenta) === 'bancos' ? RUTA_BANCOS : RUTA_CUENTAS_DINERO} target="_blank" className="font-semibold underline">Ver cuenta</Link>
    </p>
  );
}

function RenglonesResumen({ props, abierto, alternar }: {
  props: PasoConfirmarCompraProps;
  abierto: EditorAbierto;
  alternar: (clave: Exclude<EditorAbierto, null>) => void;
}) {
  const ubicacion = props.datos.ubicaciones.find((u) => u.id === props.ubicacionId)?.nombre ?? 'Elija dónde se guarda';
  return (
    <div className="flex flex-col gap-2">
      {props.pedido && !props.yaGuardada && (
        <RenglonConfirmar etiqueta="Llega el" valor={textoDia(props.pedido.llega)} abierto={abierto === 'fecha'} onAlternar={() => alternar('fecha')}>
          <EditorFechaPedido proveedor={props.proveedor} llega={props.pedido.llega} notas={props.pedido.notas}
            onFecha={props.pedido.onFecha} onNotas={props.pedido.onNotas} />
        </RenglonConfirmar>
      )}
      {props.onUbicacion && !props.yaGuardada && (
        <RenglonConfirmar etiqueta="Se recibe en" valor={ubicacion} abierto={abierto === 'ubicacion'} onAlternar={() => alternar('ubicacion')}>
          <EditorUbicacion ubicaciones={props.datos.ubicaciones} valor={props.ubicacionId ?? ''} onElegir={(id) => { props.onUbicacion?.(id); alternar('ubicacion'); }} />
        </RenglonConfirmar>
      )}
      {props.recibe && !props.yaGuardada && (
        <p className="flex min-h-12 items-center rounded-tile bg-light px-3.5 py-2.5 text-sm text-muted ring-1 ring-line">Recibe&nbsp;<strong className="min-w-0 break-words font-semibold text-dark">{props.recibe}</strong></p>
      )}
      {props.compra && (
        <>
          <RenglonConfirmar etiqueta="Pago" valor={resumenPago(props.compra, props.proveedor)} abierto={abierto === 'pago'} onAlternar={() => alternar('pago')}>
            <EditorPago c={props.compra} />
          </RenglonConfirmar>
          <AvisoSaldo c={props.compra} />
          <RenglonConfirmar etiqueta="Documento" valor={TEXTO_TIPO[props.compra.doc.tipo]} abierto={abierto === 'documento'} onAlternar={() => alternar('documento')}>
            <EditorDocumento c={props.compra} />
          </RenglonConfirmar>
        </>
      )}
    </div>
  );
}

function PieConfirmar({ total, textoGuardar, enviando, onGuardar, onAtras }: {
  total: number; textoGuardar: string; enviando: boolean; onGuardar: () => void; onAtras?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-medium text-muted">Total</p>
        <p className="tabular whitespace-nowrap text-2xl font-semibold tracking-tight text-dark">{formatCurrency(total)}</p>
      </div>
      <div className="flex items-center gap-2">
        {onAtras && (
          <button type="button" onClick={onAtras} aria-label="Atrás"
            className="grid size-12 flex-none place-items-center rounded-tile bg-light text-dark ring-1 ring-line hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <ArrowLeft size={18} aria-hidden />
          </button>
        )}
        <button type="button" onClick={onGuardar} disabled={enviando}
          className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-tile bg-primary px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 sm:flex-none">
          {enviando ? 'Guardando…' : textoGuardar}
        </button>
      </div>
    </div>
  );
}

export function PasoConfirmarCompra(props: PasoConfirmarCompraProps) {
  const { forma, compra } = props;
  const [abierto, setAbierto] = useState<EditorAbierto>(props.onUbicacion && !props.ubicacionId ? 'ubicacion' : null);
  const alternar = (k: Exclude<EditorAbierto, null>) => setAbierto((a) => (a === k ? null : k));
  const porId = new Map(props.datos.productos.map((p) => [p.id, p]));
  const total = compra ? compra.montos.total : forma.total;
  const errorTexto = (forma.marcar ? forma.falta : null) ?? (compra?.marcar ? compra.falta : null);
  return (
    <div className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5">
      {props.proveedor && <p className="text-sm font-medium text-muted">Proveedor: <strong className="text-dark">{props.proveedor.nombre}</strong></p>}
      <RenglonesResumen props={props} abierto={abierto} alternar={alternar} />
      <ProductosYAvisos props={props} porId={porId} />
      {errorTexto && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{errorTexto}</p>}
      <PieConfirmar total={total} textoGuardar={props.textoGuardar} enviando={props.enviando} onGuardar={props.onGuardar} onAtras={props.yaGuardada ? undefined : props.onAtras} />
    </div>
  );
}
