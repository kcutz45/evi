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

import { HandCoins, UserRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { datosQueFaltan, esSinNit, formaDesdeCliente, formaDesdeCredito, type FormaAbono, type FormaCredito } from '@/lib/fiado';
import { RUTA_CLIENTES, rutaCliente } from '@/lib/routes';
import type { EstadoCuenta, FormaCliente } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { CabeceraPantalla } from '../CabeceraPantalla';
import { ID_PANEL_FICHA, idTabFicha, Pestanas } from '../ficha/Pestanas';
import { ComprasCliente } from './ficha/ComprasCliente';
import { DatosClienteFicha } from './ficha/DatosClienteFicha';
import { ResumenCliente } from './ficha/ResumenCliente';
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
  abrirAbono?: boolean;
  onAbonar: (f: FormaAbono) => Promise<string | null>;
  onGuardarDatos: (f: FormaCliente) => Promise<string | null>;
  onCambiarCredito: (f: FormaCredito) => Promise<string | null>;
}

type HojaAbierta = 'abono' | 'datos' | 'credito' | null;
type PestanaCliente = 'resumen' | 'compras' | 'abonos' | 'datos';

const PESTANAS: { valor: PestanaCliente; texto: string }[] = [
  { valor: 'resumen', texto: 'Resumen' }, { valor: 'compras', texto: 'Compras' }, { valor: 'abonos', texto: 'Abonos' }, { valor: 'datos', texto: 'Datos y crédito' },
];

function frase(e: EstadoCuenta): string {
  const c = e.cliente;
  const faltan = datosQueFaltan(c);
  const base = [esSinNit(c.nit) ? 'Sin NIT (CF)' : `NIT ${c.nit}`, c.telefono ? `Tel. ${c.telefono}` : null].filter(Boolean).join(' · ');
  return faltan.length ? `${base} · Falta: ${faltan.join(', ')}` : base;
}

function Contenido({ p, activa, abrir }: { p: PantallaCuentaClienteProps; activa: PestanaCliente; abrir: (h: HojaAbierta) => void }) {
  const c = p.estado.cliente;
  if (activa === 'compras') return <ComprasCliente companyId={p.companyId} clienteId={c.id} />;
  if (activa === 'abonos') return <ListaAbonos abonos={p.estado.abonos} veMontos={p.estado.veMontos} />;
  if (activa === 'datos') return <DatosClienteFicha c={c} onDatos={() => abrir('datos')} onCredito={p.esDueno ? () => abrir('credito') : undefined} />;
  return <ResumenCliente companyId={p.companyId} estado={p.estado} debe={p.debe} />;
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
  const [activa, setActiva] = useState<PestanaCliente>('resumen');
  const [hoja, setHoja] = useState<HojaAbierta>(() => (p.abrirAbono && p.debe > 0 ? 'abono' : null));
  // Sin deuda no hay abono que registrar (la base lo rechazaría).
  const abrir = (h: HojaAbierta) => setHoja(h === 'abono' && p.debe <= 0 ? null : h);
  const cerrar = () => {
    setHoja(null);
    if (p.abrirAbono) router.replace(rutaCliente(p.estado.cliente.id), { scroll: false });
  };
  return (
    <div className="flex flex-col gap-4">
      <CabeceraPantalla volver={{ href: RUTA_CLIENTES, texto: 'Clientes' }} Icon={UserRound} titulo={p.estado.cliente.nombre}
        frase={frase(p.estado)} detalle={p.estado.cliente.archivado ? 'archivado' : undefined} numeros={[]}
        accion={<Button variant="mint" icon={<HandCoins size={16} aria-hidden />} disabled={p.debe <= 0} onClick={() => abrir('abono')}>Abonar</Button>} />
      <Pestanas etiqueta="Secciones del cliente" activa={activa} onElegir={setActiva}
        pestanas={PESTANAS.filter((x) => x.valor !== 'compras' || p.estado.veMontos)} />
      <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)}>
        <Contenido p={p} activa={activa} abrir={abrir} />
      </div>
      <Hojas p={p} hoja={hoja} cerrar={cerrar} />
    </div>
  );
}
