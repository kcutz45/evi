/**
 * PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La cuenta de un cliente: cuánto debe y qué vence, cuánto
 *            fiado le queda, las ventas pendientes y sus abonos. Desde
 *            aquí se abona, se completan sus datos y el Dueño le pone el
 *            límite.
 *
 * POR QUÉ EXISTE: Fase 5 (fiado). Solo pinta lo que le da
 *            hooks/useCuentaCliente.ts.
 *
 * DEPENDE DE: CabeceraPantalla, EstadoErp, ListasCuenta, HojaAbono,
 *             HojaCredito, HojaDatosCliente, lib/fiado.ts
 * USADO EN:   app/(erp)/clientes/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, HandCoins, PencilLine, ShieldCheck, UserRound, Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import {
  datosQueFaltan, disponible, esSinNit, estaVencida, sumarMontos, formaDesdeCliente, formaDesdeCredito, type FormaAbono, type FormaCredito,
} from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_CLIENTES, rutaCliente } from '@/lib/routes';
import type { EstadoCuenta, FormaCliente } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { CabeceraPantalla, type NumeroCabecera } from '../CabeceraPantalla';
import { HojaAbono } from './HojaAbono';
import { HojaCredito } from './HojaCredito';
import { HojaDatosCliente } from './HojaDatosCliente';
import { ListaAbonos, VentasPendientes } from './ListasCuenta';

export interface PantallaCuentaClienteProps {
  estado: EstadoCuenta;
  debe: number;
  cuentas: CuentaDinero[];
  errorCuentas: string | null;
  enviando: boolean;
  esDueno: boolean;
  abrirAbono?: boolean;
  onAbonar: (f: FormaAbono) => Promise<string | null>;
  onGuardarDatos: (f: FormaCliente) => Promise<string | null>;
  onCambiarCredito: (f: FormaCredito) => Promise<string | null>;
}

type HojaAbierta = 'abono' | 'datos' | 'credito' | null;

function numeros({ estado, debe, esDueno }: PantallaCuentaClienteProps, abrir: (h: HojaAbierta) => void): NumeroCabecera[] {
  const c = estado.cliente;
  const vencido = sumarMontos(estado.pendientes.filter((v) => estaVencida(v.vence)).map((v) => v.pendiente));
  const lista: NumeroCabecera[] = [{ Icon: Wallet, valor: formatCurrency(debe), texto: 'Debe', onClick: () => abrir('abono') }];
  if (vencido > 0) lista.push({ Icon: AlertTriangle, valor: formatCurrency(vencido), texto: 'Vencido', alerta: true, onClick: () => abrir('abono') });
  const credito = c.bloqueado ? 'Bloqueado' : c.limite > 0 ? formatCurrency(disponible({ ...c, debe })) : 'Sin crédito';
  // «Disponible de Q500» se leía como si Q500 fuera lo disponible (y se cortaba en celular).
  const texto = c.limite > 0 && !c.bloqueado ? 'Crédito disponible' : 'Crédito';
  // El número del crédito abre su hoja: solo el Dueño la tiene; los demás lo ven sin tocar.
  lista.push({ Icon: ShieldCheck, valor: credito, texto, alerta: c.bloqueado, onClick: () => abrir(esDueno ? 'credito' : 'abono') });
  return lista;
}

function frase(e: EstadoCuenta): string {
  const c = e.cliente;
  const faltan = datosQueFaltan(c);
  const base = [esSinNit(c.nit) ? 'Sin NIT (CF)' : `NIT ${c.nit}`, c.telefono ? `Tel. ${c.telefono}` : null].filter(Boolean).join(' · ');
  return faltan.length ? `${base} · Falta: ${faltan.join(', ')}` : base;
}

function Acciones({ p, abrir }: { p: PantallaCuentaClienteProps; abrir: (h: HojaAbierta) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="mint" icon={<HandCoins size={16} aria-hidden />} disabled={p.debe <= 0} onClick={() => abrir('abono')}>Abonar</Button>
      <Button variant="soft" icon={<PencilLine size={16} aria-hidden />} onClick={() => abrir('datos')}>Datos</Button>
      {p.esDueno && <Button variant="soft" icon={<ShieldCheck size={16} aria-hidden />} onClick={() => abrir('credito')}>Crédito</Button>}
    </div>
  );
}

function Hojas({ p, hoja, cerrar }: { p: PantallaCuentaClienteProps; hoja: HojaAbierta; cerrar: () => void }) {
  const c = p.estado.cliente;
  if (hoja === 'abono') {
    return <HojaAbono nombre={c.nombre} debe={p.debe} cuentas={p.cuentas} errorCuentas={p.errorCuentas} enviando={p.enviando}
      onAbonar={p.onAbonar} onCerrar={cerrar} />;
  }
  if (hoja === 'datos') {
    return <HojaDatosCliente titulo="Datos del cliente" inicial={formaDesdeCliente(c)} enviando={p.enviando} onGuardar={p.onGuardarDatos} onCerrar={cerrar} />;
  }
  if (hoja === 'credito' && p.esDueno) {
    return <HojaCredito nombre={c.nombre} inicial={formaDesdeCredito(c)} enviando={p.enviando} onGuardar={p.onCambiarCredito} onCerrar={cerrar} />;
  }
  return null;
}

export function PantallaCuentaCliente(p: PantallaCuentaClienteProps) {
  const router = useRouter();
  const [hoja, setHoja] = useState<HojaAbierta>(() => (p.abrirAbono && p.debe > 0 ? 'abono' : null));
  // Sin deuda no hay abono que registrar (la base lo rechazaría).
  const abrir = (h: HojaAbierta) => setHoja(h === 'abono' && p.debe <= 0 ? null : h);
  const cerrar = () => {
    setHoja(null);
    if (p.abrirAbono) router.replace(rutaCliente(p.estado.cliente.id), { scroll: false });
  };
  return (
    <div className="flex flex-col gap-3.5">
      <CabeceraPantalla volver={{ href: RUTA_CLIENTES, texto: 'Clientes y fiado' }} Icon={UserRound} titulo={p.estado.cliente.nombre}
        frase={frase(p.estado)} detalle={p.estado.cliente.archivado ? 'archivado' : undefined} numeros={numeros(p, abrir)}
        accion={<Acciones p={p} abrir={abrir} />} />
      <div className="grid gap-5 lg:grid-cols-2">
        <VentasPendientes ventas={p.estado.pendientes} />
        <ListaAbonos abonos={p.estado.abonos} veMontos={p.estado.veMontos} />
      </div>
      <Hojas p={p} hoja={hoja} cerrar={cerrar} />
    </div>
  );
}
