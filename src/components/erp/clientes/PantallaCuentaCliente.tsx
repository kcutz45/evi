/**
 * PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha de un cliente: sus datos con lo que debe y, debajo, sus
 *            pestañas (resumen, crédito, compras y abonos). Desde aquí se abona, se completan sus datos y el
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

import { ClipboardList, CreditCard, HandCoins, PencilLine, ShoppingBag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { estaVencida, formaDesdeCliente, formaDesdeCredito, sumarMontos, type FormaAbono, type FormaCredito } from '@/lib/fiado';
import { RUTA_CLIENTES, rutaCliente } from '@/lib/routes';
import type { FotoDeCliente } from '@/hooks/useFotosClientes';
import type { TipoPrecio } from '@/hooks/useTipoPrecio';
import type { EstadoCuenta, FormaCliente } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { MarcoFicha } from '../ficha/MarcoFicha';
import { NavFicha, type SeccionFicha } from '../ficha/NavFicha';
import { ComprasCliente } from './ficha/ComprasCliente';
import { CreditoFicha } from './ficha/CreditoFicha';
import { CampoFoto } from './ficha/FotoCliente';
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
    return <HojaDatosCliente titulo="Datos del cliente" inicial={inicial} enviando={p.enviando} tipoPrecio={p.tipoPrecio} foto={<CampoFoto nombre={c.nombre} foto={p.foto} />} onGuardar={p.onGuardarDatos} onCerrar={cerrar} />;
  }
  if (hoja === 'credito' && p.esDueno) {
    return <HojaCredito nombre={c.nombre} inicial={formaDesdeCredito(c)} enviando={p.enviando} onGuardar={p.onCambiarCredito} onCerrar={cerrar} />;
  }
  return null;
}

// Un solo botón lleno: el que se viene a usar.
function Acciones({ debe, onAbrir }: { debe: number; onAbrir: (h: HojaAbierta) => void }) {
  return (
    <>
      <Button variant="soft" icon={<PencilLine size={15} aria-hidden />} onClick={() => onAbrir('datos')}><span className="sr-only sm:not-sr-only">Editar datos</span></Button>
      {debe > 0 && <Button icon={<HandCoins size={16} aria-hidden />} onClick={() => onAbrir('abono')}>Registrar abono</Button>}
    </>
  );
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
    <>
      <MarcoFicha volver={{ href: RUTA_CLIENTES, texto: 'Clientes' }} nombre={p.estado.cliente.nombre} activa={activa}
        acciones={<Acciones debe={p.debe} onAbrir={abrir} />}
        perfil={<PerfilCliente c={p.estado.cliente} debe={p.debe} vencido={vencido} tipoPrecio={p.tipoPrecio.nombre} foto={p.foto}
          resumen={<SaldoCliente estado={p.estado} debe={p.debe} vencido={vencido} />} />}
        secciones={<NavFicha etiqueta="Secciones del cliente" activa={activa} onElegir={setActiva}
          secciones={SECCIONES.filter((x) => p.estado.veMontos || SIN_MONTOS.includes(x.valor))} />}>
        <Contenido p={p} activa={activa} onCredito={p.esDueno ? () => abrir('credito') : undefined} />
      </MarcoFicha>
      <Hojas p={p} hoja={hoja} cerrar={cerrar} />
    </>
  );
}
