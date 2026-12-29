/**
 * TarjetasCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las tarjetas de la revisión final: dónde se recibe, cómo se paga y qué documento lo respalda.
 *
 * POR QUÉ EXISTE: Se separan de PasoConfirmarCompra para que cada una diga sus datos sin abrirla.
 *
 * DEPENDE DE: TarjetaRevision, EditorPagoConfirmar, lib/compraDirecta.ts
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
'use client';

import { FileText, Warehouse, Wallet } from 'lucide-react';
import Link from 'next/link';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { textoDiaLargo } from '@/lib/calendarioPedidos';
import { avisoSaldo, OPCIONES_MODALIDAD, pagoDeHoy } from '@/lib/compraDirecta';
import { claseDe } from '@/lib/cuentasDinero';
import { TEXTO_TIPO } from '@/lib/facturas';
import { formatCurrency } from '@/lib/formatCurrency';
import { TEXTO_METODO } from '@/lib/pagos';
import { RUTA_BANCOS, RUTA_CUENTAS_DINERO } from '@/lib/routes';
import type { Ubicacion } from '@/types/inventario';
import { EditorDocumento, EditorPago, EditorUbicacion } from './EditorPagoConfirmar';
import { TarjetaRevision, type DetalleRevision } from './TarjetaRevision';

interface Plegable { abierto: boolean; onAlternar: () => void }

export function TarjetaRecepcion({ ubicaciones, valor, recibe, onElegir, ...p }: Plegable & { ubicaciones: Ubicacion[]; valor: string; recibe?: string; onElegir: (id: string) => void }) {
  return (
    <TarjetaRevision Icon={Warehouse} titulo="Lugar de recepción" valor={ubicaciones.find((u) => u.id === valor)?.nombre ?? 'Seleccione la ubicación'}
      detalles={recibe ? [['Recibe', recibe]] : []} {...p}>
      <EditorUbicacion ubicaciones={ubicaciones} valor={valor} onElegir={onElegir} />
    </TarjetaRevision>
  );
}

const cuentaDe = (c: FormaCompraDirecta) => c.cuentas.data.find((x) => x.id === c.pago.cuentaId);

function detallesPago(c: FormaCompraDirecta): DetalleRevision[] {
  const { doc, pago, montos } = c;
  const cuenta = cuentaDe(c);
  const hoy = pagoDeHoy(doc, montos.total);
  const vence: DetalleRevision[] = doc.modalidad !== 'contado' && doc.vence ? [['Vence', textoDiaLargo(doc.vence)]] : [];
  if (doc.modalidad === 'credito') return [['Saldo pendiente', formatCurrency(montos.total)], ...vence];
  return [
    ...(doc.modalidad === 'parcial' ? [['Pago de hoy', formatCurrency(hoy)], ['Saldo pendiente', formatCurrency(Math.max(0, montos.total - hoy))]] as DetalleRevision[] : []),
    ...vence,
    ['Cuenta de origen', cuenta?.nombre ?? 'Sin seleccionar'],
    ['Medio de pago', TEXTO_METODO[pago.metodo]],
    ...(cuenta?.saldo !== undefined ? [['Saldo disponible', formatCurrency(cuenta.saldo)] as DetalleRevision] : []),
  ];
}

function AvisoSaldo({ c }: { c: FormaCompraDirecta }) {
  const cuenta = cuentaDe(c);
  const aviso = avisoSaldo(cuenta, pagoDeHoy(c.doc, c.montos.total));
  if (!aviso) return null;
  return (
    <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm text-gold-ink">
      {aviso} <Link href={cuenta && claseDe(cuenta) === 'bancos' ? RUTA_BANCOS : RUTA_CUENTAS_DINERO} target="_blank" className="font-semibold underline">Registrar ingreso</Link>
    </p>
  );
}

export function TarjetaPago({ c, ...p }: Plegable & { c: FormaCompraDirecta }) {
  return (
    <TarjetaRevision alta Icon={Wallet} titulo="Pago" valor={OPCIONES_MODALIDAD.find((o) => o.valor === c.doc.modalidad)?.titulo ?? ''}
      detalles={detallesPago(c)} aviso={<AvisoSaldo c={c} />} {...p}>
      <EditorPago c={c} />
    </TarjetaRevision>
  );
}

export function TarjetaDocumento({ c, ...p }: Plegable & { c: FormaCompraDirecta }) {
  const { doc, montos } = c;
  const numero = [doc.tipo === 'factura' ? doc.serie.trim() : '', doc.numero.trim()].filter(Boolean).join('-');
  const detalles: DetalleRevision[] = [
    ...(doc.tipo === 'sin_documento' ? [] : [['Número', numero || 'Pendiente de registrar'] as DetalleRevision]),
    ['Fecha', textoDiaLargo(doc.fecha)],
    ...(c.separa && montos.iva > 0 ? [['IVA incluido', formatCurrency(montos.iva)] as DetalleRevision] : []),
  ];
  return <TarjetaRevision Icon={FileText} titulo="Documento" valor={TEXTO_TIPO[doc.tipo]} detalles={detalles} {...p}><EditorDocumento c={c} /></TarjetaRevision>;
}
