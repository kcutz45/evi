/**
 * PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha de un cliente: sus datos y, en el lateral derecho,
 *            cuánto debe y sus secciones (resumen, crédito, compras y
 *            abonos). Desde aquí se abona, se completan sus datos y el
 *            Dueño le pone el límite.
 *
 * POR QUÉ EXISTE: Fase 5 (fiado). Solo pinta lo que le da
 *            hooks/useCuentaCliente.ts.
 *
 * DEPENDE DE: ficha/NavFicha, clientes/ficha, ListasCuenta, HojaAbono,
 *             HojaCredito, HojaDatosCliente, lib/fiado.ts
 * USADO EN:   app/(erp)/clientes/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, ClipboardList, CreditCard, HandCoins, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { estaVencida, formaDesdeCliente, formaDesdeCredito, sumarMontos, type FormaAbono, type FormaCredito } from '@/lib/fiado';
import { RUTA_CLIENTES, rutaCliente } from '@/lib/routes';
import type { FotoDeCliente } from '@/hooks/useFotosClientes';
import type { TipoPrecio } from '@/hooks/useTipoPrecio';
import type { EstadoCuenta, FormaCliente } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { NavFicha, type SeccionFicha } from '../ficha/NavFicha';
import { ID_PANEL_FICHA, idTabFicha } from '../ficha/Pestanas';
import { ComprasCliente } from './ficha/ComprasCliente';
import { CreditoFicha } from './ficha/CreditoFicha';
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
  foto: FotoDeCliente;
  abrirAbono?: boolean;
  onAbonar: (f: FormaAbono) => Promise<string | null>;
  onGuardarDatos: (f: FormaCliente) => Promise<string | null>;
  onCambiarCredito: (f: FormaCredito) => Promise<string | null>;
}

type HojaAbierta = 'abono' | 'datos' | 'credito' | null;
type SeccionCliente = 'resumen' | 'credito' | 'compras' | 'abonos';

const SECCIONES: SeccionFicha<SeccionCliente>[] = [
  { valor: 'resumen', texto: 'Resumen', corto: 'Resumen', Icon: ClipboardList },
  { valor: 'credito', texto: 'Crédito', corto: 'Crédito', Icon: CreditCard },
  { valor: 'compras', texto: 'Historial de compras', corto: 'Compras', Icon: ShoppingBag },
  { valor: 'abonos', texto: 'Historial de abonos', corto: 'Abonos', Icon: HandCoins },
];

// Sin permiso de ver la caja, la base solo entrega las ventas del turno propio:
// el resumen y las compras saldrían incompletos y no se muestran.
const SIN_MONTOS: SeccionCliente[] = ['credito', 'abonos'];

function Contenido({ p, activa, onCredito }: { p: PantallaCuentaClienteProps; activa: SeccionCliente; onCredito?: () => void }) {
  if (activa === 'credito') return <CreditoFicha estado={p.estado} onCredito={onCredito} />;
  if (activa === 'compras') return <ComprasCliente companyId={p.companyId} clienteId={p.estado.cliente.id} />;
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
    return <HojaDatosCliente titulo="Datos del cliente" inicial={inicial} enviando={p.enviando} tipoPrecio={p.tipoPrecio} onGuardar={p.onGuardarDatos} onCerrar={cerrar} />;
  }
  if (hoja === 'credito' && p.esDueno) {
    return <HojaCredito nombre={c.nombre} inicial={formaDesdeCredito(c)} enviando={p.enviando} onGuardar={p.onCambiarCredito} onCerrar={cerrar} />;
  }
  return null;
}

export function PantallaCuentaCliente(p: PantallaCuentaClienteProps) {
  const router = useRouter();
  const [activa, setActiva] = useState<SeccionCliente>(p.estado.veMontos ? 'resumen' : 'credito');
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
      {/* PC: el lateral a la derecha. Teléfono: datos, saldo, secciones y contenido, en ese orden. */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr]">
        <PerfilCliente c={p.estado.cliente} debe={p.debe} vencido={vencido} tipoPrecio={p.tipoPrecio.nombre} foto={p.foto} onDatos={() => abrir('datos')} />
        <aside aria-label="Saldo y secciones" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <SaldoCliente estado={p.estado} debe={p.debe} vencido={vencido} onAbonar={() => abrir('abono')} />
          <NavFicha etiqueta="Secciones del cliente" activa={activa} onElegir={setActiva}
            secciones={SECCIONES.filter((x) => p.estado.veMontos || SIN_MONTOS.includes(x.valor))} />
        </aside>
        <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)} className="min-w-0">
          <Contenido p={p} activa={activa} onCredito={p.esDueno ? () => abrir('credito') : undefined} />
        </div>
      </div>
      <Hojas p={p} hoja={hoja} cerrar={cerrar} />
    </div>
  );
}
