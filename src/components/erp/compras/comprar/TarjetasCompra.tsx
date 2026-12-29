/**
 * TarjetasCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las tarjetas de la revisión final: dónde se recibe, cómo se paga y qué documento lo respalda.
 *
 * POR QUÉ EXISTE: Se separan de PasoConfirmarCompra para que cada una diga sus datos sin abrirla.
 *
 * DEPENDE DE: TarjetaRevision, EditorPagoConfirmar, lib/compraDirecta.ts,
 *             fondos/SolicitarFondos.tsx
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
'use client';

import { FileText, Warehouse, Wallet } from 'lucide-react';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { textoDiaLargo } from '@/lib/calendarioPedidos';
import { avisoSaldo, OPCIONES_MODALIDAD, pagoDeHoy } from '@/lib/compraDirecta';
import { TEXTO_TIPO } from '@/lib/facturas';
import { formatCurrency } from '@/lib/formatCurrency';
import { TEXTO_METODO } from '@/lib/pagos';
import type { Ubicacion } from '@/types/inventario';
import { SolicitarFondos } from '../../fondos/SolicitarFondos';
import { EditorDocumento, EditorPago, EditorUbicacion } from './EditorPagoConfirmar';
import { TarjetaRevision, type DetalleRevision } from './TarjetaRevision';

interface Plegable { abierto: boolean; onAlternar: () => void }

export function TarjetaRecepcion({ ubicaciones, valor, recibe, onElegir, ...p }: Plegable & { ubicaciones: Ubicacion[]; valor: string; recibe?: string; onElegir: (id: string) => void }) {
  return (
    <TarjetaRevision Icon={Warehouse} titulo="Recepción" valor={ubicaciones.find((u) => u.id === valor)?.nombre ?? 'Seleccione la ubicación'}
      pendiente={!valor} detalles={recibe ? [['Recibe', recibe]] : []} {...p}>
      <EditorUbicacion ubicaciones={ubicaciones} valor={valor} onElegir={onElegir} />
    </TarjetaRevision>
  );
}

const cuentaDe = (c: FormaCompraDirecta) => c.cuentas.data.find((x) => x.id === c.pago.cuentaId);

const conMayuscula = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Cuánto se paga hoy y cuánto queda va en el resumen.
function detallesPago(c: FormaCompraDirecta): DetalleRevision[] {
  const { doc, pago } = c;
  const cuenta = cuentaDe(c);
  const vence: DetalleRevision[] = doc.modalidad !== 'contado' && doc.vence ? [['Vence', conMayuscula(textoDiaLargo(doc.vence))]] : [];
  if (doc.modalidad === 'credito') return vence;
  return [
    ...vence,
    ['Cuenta de origen', cuenta?.nombre ?? 'Sin seleccionar'],
    ['Medio de pago', TEXTO_METODO[pago.metodo]],
    ...(cuenta?.saldo !== undefined ? [['Saldo disponible', formatCurrency(cuenta.saldo)] as DetalleRevision] : []),
  ];
}

function AvisoSaldo({ c, proveedor }: { c: FormaCompraDirecta; proveedor?: { id: string; nombre: string } }) {
  if (c.cuentas.error) {
    return (
      <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm text-gold-ink">
        <span>{c.cuentas.error}</span>
        <button type="button" onClick={c.cuentas.recargar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
      </p>
    );
  }
  const cuenta = cuentaDe(c);
  const monto = pagoDeHoy(c.doc, c.montos.total);
  const aviso = avisoSaldo(cuenta, monto);
  if (!cuenta || (!aviso && !c.sinFondos)) return null;
  return (
    <div className="flex flex-col gap-2">
      {aviso && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm text-gold-ink">{aviso}</p>}
      <SolicitarFondos cuentaId={cuenta.id} monto={monto} motivo={`Compra a ${proveedor?.nombre ?? 'proveedor'}`} proveedorId={proveedor?.id} />
    </div>
  );
}

export function TarjetaPago({ c, proveedor, ...p }: Plegable & { c: FormaCompraDirecta; proveedor?: { id: string; nombre: string } }) {
  return (
    <TarjetaRevision alta Icon={Wallet} titulo="Pago" valor={OPCIONES_MODALIDAD.find((o) => o.valor === c.doc.modalidad)?.titulo ?? ''}
      detalles={detallesPago(c)} aviso={<AvisoSaldo c={c} proveedor={proveedor} />} {...p}>
      <EditorPago c={c} />
    </TarjetaRevision>
  );
}

export function TarjetaDocumento({ c, ...p }: Plegable & { c: FormaCompraDirecta }) {
  const { doc } = c;
  const numero = [doc.tipo === 'factura' ? doc.serie.trim() : '', doc.numero.trim()].filter(Boolean).join('-');
  const detalles: DetalleRevision[] = [
    ...(doc.tipo === 'sin_documento' ? [] : [['Número', numero || 'Pendiente de registrar'] as DetalleRevision]),
    ['Fecha', conMayuscula(textoDiaLargo(doc.fecha))],
  ];
  return <TarjetaRevision Icon={FileText} titulo="Documento" valor={TEXTO_TIPO[doc.tipo]} detalles={detalles} {...p}><EditorDocumento c={c} /></TarjetaRevision>;
}
