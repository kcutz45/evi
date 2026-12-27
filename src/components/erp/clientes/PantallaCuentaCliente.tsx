/**
 * PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha de un cliente por pestañas: resumen, compras, abonos,
 *            y datos con su crédito. Desde aquí se abona, se completan sus
 *            datos y el Dueño le pone el límite.
 *
 * POR QUÉ EXISTE: Fase 5 (fiado). Solo pinta lo que le da
 *            hooks/useCuentaCliente.ts.
 *
 * DEPENDE DE: CabeceraPantalla, ficha/Pestanas, clientes/ficha, ListasCuenta, HojaAbono,
 *             HojaCredito, HojaDatosCliente, lib/fiado.ts
 * USADO EN:   app/(erp)/clientes/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { estaVencida, formaDesdeCliente, formaDesdeCredito, sumarMontos, type FormaAbono, type FormaCredito } from '@/lib/fiado';
import { RUTA_CLIENTES, rutaCliente } from '@/lib/routes';
import type { TipoPrecio } from '@/hooks/useTipoPrecio';
import type { EstadoCuenta, FormaCliente } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { ID_PANEL_FICHA, idTabFicha, Pestanas } from '../ficha/Pestanas';
import { ComprasCliente } from './ficha/ComprasCliente';
import { PerfilCliente } from './ficha/PerfilCliente';
import { ResumenCliente } from './ficha/ResumenCliente';
import { SaldoCliente } from './ficha/SaldoCliente';
import { HojaAbono } from './HojaAbono';
import { HojaCredito } from './HojaCredito';
import { HojaDatosCliente } from './HojaDatosCliente';
import { ListaAbonos } from './ListasCuenta';

export interface PantallaCuentaClienteProps {
  companyId: string;
  estado: EstadoCuenta;
  debe: number;
  cuentas: CuentaDinero[];
  errorCuentas: string | null;
  enviando: boolean;
  esDueno: boolean;
  tipoPrecio: TipoPrecio;
  abrirAbono?: boolean;
  onAbonar: (f: FormaAbono) => Promise<string | null>;
  onGuardarDatos: (f: FormaCliente) => Promise<string | null>;
  onCambiarCredito: (f: FormaCredito) => Promise<string | null>;
}

type HojaAbierta = 'abono' | 'datos' | 'credito' | null;
type PestanaCliente = 'resumen' | 'compras' | 'abonos';

const PESTANAS: { valor: PestanaCliente; texto: string }[] = [
  { valor: 'resumen', texto: 'Resumen' }, { valor: 'compras', texto: 'Historial de compras' }, { valor: 'abonos', texto: 'Historial de abonos' },
];

function Contenido({ p, activa }: { p: PantallaCuentaClienteProps; activa: PestanaCliente }) {
  const c = p.estado.cliente;
  if (activa === 'compras') return <ComprasCliente companyId={p.companyId} clienteId={c.id} />;
  if (activa === 'abonos') return <ListaAbonos abonos={p.estado.abonos} veMontos={p.estado.veMontos} />;
  return <ResumenCliente companyId={p.companyId} estado={p.estado} />;
}

function Hojas({ p, hoja, cerrar }: { p: PantallaCuentaClienteProps; hoja: HojaAbierta; cerrar: () => void }) {
  const c = p.estado.cliente;
  if (hoja === 'abono') {
    return <HojaAbono nombre={c.nombre} debe={p.debe} cuentas={p.cuentas} errorCuentas={p.errorCuentas} enviando={p.enviando}
      onAbonar={p.onAbonar} onCerrar={cerrar} />;
  }
  if (hoja === 'datos') {
    const inicial = { ...formaDesdeCliente(c), ...(p.tipoPrecio.opciones ? { listaPrecio: p.tipoPrecio.valor } : {}) };
    return <HojaDatosCliente titulo="Datos del cliente" inicial={inicial} enviando={p.enviando} tiposPrecio={p.tipoPrecio.opciones} onGuardar={p.onGuardarDatos} onCerrar={cerrar} />;
  }
  if (hoja === 'credito' && p.esDueno) {
    return <HojaCredito nombre={c.nombre} inicial={formaDesdeCredito(c)} enviando={p.enviando} onGuardar={p.onCambiarCredito} onCerrar={cerrar} />;
  }
  return null;
}

export function PantallaCuentaCliente(p: PantallaCuentaClienteProps) {
  const router = useRouter();
  const [activa, setActiva] = useState<PestanaCliente>('resumen');
  const [hoja, setHoja] = useState<HojaAbierta>(() => (p.abrirAbono && p.debe > 0 ? 'abono' : null));
  // Sin deuda no hay abono que registrar (la base lo rechazaría).
  const abrir = (h: HojaAbierta) => setHoja(h === 'abono' && p.debe <= 0 ? null : h);
  const cerrar = () => {
    setHoja(null);
    if (p.abrirAbono) router.replace(rutaCliente(p.estado.cliente.id), { scroll: false });
  };
  const vencido = sumarMontos(p.estado.pendientes.filter((v) => estaVencida(v.vence)).map((v) => v.pendiente));
  return (
    <div className="flex flex-col gap-3">
      <Link href={RUTA_CLIENTES} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-muted hover:text-dark lg:min-h-0">
        <ArrowLeft size={15} aria-hidden /> Clientes
      </Link>
      <PerfilCliente c={p.estado.cliente} debe={p.debe} vencido={vencido} tipoPrecio={p.tipoPrecio.nombre} onDatos={() => abrir('datos')} onCredito={p.esDueno ? () => abrir('credito') : undefined}
        saldo={<SaldoCliente estado={p.estado} debe={p.debe} vencido={vencido} onAbonar={() => abrir('abono')} />} />
      <Pestanas etiqueta="Secciones del cliente" activa={activa} onElegir={setActiva}
        pestanas={PESTANAS.filter((x) => x.valor !== 'compras' || p.estado.veMontos)} />
      <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)}><Contenido p={p} activa={activa} /></div>
      <Hojas p={p} hoja={hoja} cerrar={cerrar} />
    </div>
  );
}
