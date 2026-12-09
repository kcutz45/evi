/**
 * PantallaCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo unificado de Caja con pestañas según permisos:
 *            1) Turno actual (abrir, gestión de efectivo, cerrar y ventas),
 *            2) Registro de ventas (historial y tickets 80 mm),
 *            3) Turnos y arqueos (pendientes e historial aprobado),
 *            4) Cuentas y bancos (visible únicamente para roles autorizados).
 *
 * POR QUÉ EXISTE: Agrupa toda la operación de caja en un solo módulo con
 *            acceso visible en la parte superior y textos con voseo,
 *            como el resto de EVI, ocultando bancos a quienes no tienen permiso.
 *
 * DEPENDE DE: CabeceraPantalla, HojaAbrirCaja, HojaMovimientoCaja,
 *             HojaCerrarCaja, TurnosPorCuadrar, PanelCuentasCaja,
 *             ResumenTurno, ListaVentasTurno
 * USADO EN:   app/(erp)/caja/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, Ban, HandCoins, Lock, LockOpen, Receipt, ShoppingCart, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ACCION_CABECERA, CabeceraPantalla, type NumeroCabecera } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { Button } from '@/components/ui/Button';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { MovimientoCajaValido } from '@/lib/movimientoCaja';
import { rutaAbonarCliente, RUTA_INICIO, RUTA_VENDER } from '@/lib/routes';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import type { CierreCaja, ResumenCaja, TurnoCaja } from '@/lib/ventaSchemas';
import type { Conteo } from '@/types/ventas';
import { BarraPestanasCaja, idPanelCaja, idTabCaja, type PestanaCaja } from './BarraPestanasCaja';
import { ListaVentasTurno } from './ListaVentasTurno';
import { ModalesCaja, type HojaCaja } from './ModalesCaja';
import { PanelArqueosCaja } from './PanelArqueosCaja';
import { PanelCuentasCaja } from './PanelCuentasCaja';
import { PanelVentasCaja } from './PanelVentasCaja';
import { ResumenTurno } from './ResumenTurno';

interface PantallaCajaProps {
  companyId: string;
  empresa: EmpresaTicket;
  resumen: ResumenCaja;
  isLoading: boolean;
  error: string | null;
  onReintentar: () => void;
  ocupado: boolean;
  errorAccion: string | null;
  onLimpiarError: () => void;
  onAbrir: (conteo: Conteo) => Promise<boolean>;
  onMoverEfectivo: (mov: MovimientoCajaValido) => Promise<boolean>;
  onCerrarCaja: (conteo: Conteo) => Promise<CierreCaja | null>;
  onCuadrar: (turnoId: string) => Promise<boolean>;
  onAnularVenta: (ventaId: string, motivo: string) => Promise<boolean>;
  verCuentas: boolean;
  verTurnos: boolean;
  puedeAnular: boolean;
  esDueno: boolean;
}

function numerosDe(turno: TurnoCaja, irALista: () => void): NumeroCabecera[] {
  return [
    { Icon: Receipt, valor: String(turno.ventas), texto: turno.ventas === 1 ? 'venta' : 'ventas', onClick: irALista },
    { Icon: Wallet, valor: formatCurrency(turno.total), texto: 'vendido en el turno', onClick: irALista },
    { Icon: Ban, valor: String(turno.anuladas), texto: turno.anuladas === 1 ? 'anulada' : 'anuladas', alerta: turno.anuladas > 0, onClick: irALista },
  ];
}

function CajaCerrada({ onAbrir }: { onAbrir: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3.5 rounded-card bg-surface px-6 py-12 text-center shadow-card ring-1 ring-line">
      <span className="grid size-12 place-items-center rounded-tile bg-track text-dark"><LockOpen size={22} strokeWidth={1.75} aria-hidden /></span>
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-dark">Abrir caja para iniciar operaciones</h2>
        <p className="mt-1 max-w-md text-sm font-normal text-muted">Registrá el efectivo inicial del turno. Al finalizar la jornada se realizará el arqueo de cierre.</p>
      </div>
      <Button variant="primary" size="lg" icon={<LockOpen size={17} strokeWidth={1.75} aria-hidden />} onClick={onAbrir}>Abrir caja</Button>
    </div>
  );
}

function ContenidoTurno({ turno, listaRef, puedeAnular, onHoja }: {
  turno: TurnoCaja | null; listaRef: React.RefObject<HTMLElement>; puedeAnular: boolean; onHoja: (h: HojaCaja) => void;
}) {
  if (!turno) return <CajaCerrada onAbrir={() => onHoja({ tipo: 'abrir' })} />;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="soft" icon={<HandCoins size={16} aria-hidden />} onClick={() => onHoja({ tipo: 'abono' })}>
          Cobrar abono
        </Button>
        <Button variant="soft" icon={<ArrowLeftRight size={16} aria-hidden />} onClick={() => onHoja({ tipo: 'movimiento' })}>
          Gestión de efectivo
        </Button>
        <Button variant="soft" icon={<Lock size={16} aria-hidden />} onClick={() => onHoja({ tipo: 'cerrar' })}>
          Cerrar caja
        </Button>
      </div>
      <ResumenTurno detalle={turno.detalle} />
      <ListaVentasTurno ref={listaRef} ventas={turno.lista} puedeAnular={puedeAnular}
        onVerTicket={(venta) => onHoja({ tipo: 'ticket', venta })}
        onAnular={(venta) => onHoja({ tipo: 'anular', venta })} />
    </>
  );
}

function CuerpoPestanas({ props, pestana, turno, verTurnos, verVentas, verArqueos, listaRef, onCuadrar, onHoja }: {
  props: PantallaCajaProps; pestana: PestanaCaja; turno: TurnoCaja | null; verTurnos: boolean;
  verVentas: number; verArqueos: number; listaRef: React.RefObject<HTMLElement>;
  onCuadrar: (id: string) => Promise<boolean>; onHoja: (h: HojaCaja) => void;
}) {
  if (pestana === 'turno') return <ContenidoTurno turno={turno} listaRef={listaRef} puedeAnular={props.puedeAnular} onHoja={onHoja} />;
  if (pestana === 'ventas') {
    return (
      <PanelVentasCaja companyId={props.companyId} version={verVentas} verTotales={verTurnos} turnoAbiertoId={turno?.id ?? null} puedeAnular={props.puedeAnular}
        onVerDetalle={(venta, esTurnoAbierto) => onHoja({ tipo: 'detalleVenta', venta, esTurnoAbierto })}
        onVerTicket={(venta) => onHoja({ tipo: 'ticket', venta })} onAnular={(venta) => onHoja({ tipo: 'anular', venta })} />
    );
  }
  if (pestana === 'arqueos' && verTurnos) {
    return (
      <PanelArqueosCaja companyId={props.companyId} version={verArqueos} pendientes={props.resumen.porCuadrar} esDueno={props.esDueno}
        ocupado={props.ocupado} error={props.errorAccion} onCuadrar={onCuadrar} onVerTurno={(t) => onHoja({ tipo: 'detalleTurno', turno: t })} />
    );
  }
  if (pestana === 'cuentas' && props.verCuentas) return <PanelCuentasCaja companyId={props.companyId} />;
  return null;
}

function ErrorCaja({ error, onReintentar }: { error: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
      <p className="font-semibold">{error}</p><Button variant="soft" onClick={onReintentar}>Reintentar</Button>
    </div>
  );
}

export function PantallaCaja(props: PantallaCajaProps) {
  const router = useRouter();
  const [hoja, setHoja] = useState<HojaCaja>(null);
  const [pestana, setPestana] = useState<PestanaCaja>('turno');
  const [verVentas, setVerVentas] = useState(0);
  const [verArqueos, setVerArqueos] = useState(0);
  const listaRef = useRef<HTMLElement>(null);
  const { resumen, isLoading, error, onReintentar } = props;
  const abrirHoja = (h: HojaCaja) => { props.onLimpiarError(); setHoja(h); };
  const cerrarHoja = () => { props.onLimpiarError(); setHoja(null); };
  const cuadrar = async (id: string) => { const ok = await props.onCuadrar(id); if (ok) setVerArqueos((v) => v + 1); return ok; };
  const anular = async (id: string, m: string) => { const ok = await props.onAnularVenta(id, m); if (ok) setVerVentas((v) => v + 1); return ok; };

  if (isLoading && !resumen.caja) return <EsqueletoLista />;
  if (error) return <ErrorCaja error={error} onReintentar={onReintentar} />;
  const { caja, turno } = resumen;
  if (!caja) return <EstadoErp tipo="sin-empresa" titulo="Esta empresa no tiene caja configurada" mensaje="Pedile al dueño que configure la caja." />;
  const irALista = () => { setPestana('turno'); window.setTimeout(() => listaRef.current?.scrollIntoView({ behavior: 'smooth' })); };
  const verTurnos = props.verTurnos || resumen.porCuadrar.length > 0;

  return (
    <div className="flex flex-col gap-5">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Inicio' }} Icon={Wallet} titulo="Caja" detalle={caja.nombre}
        frase={turno ? `Turno activo desde ${diaDeMarcaGT(turno.abiertoEn).toLowerCase()} a las ${horaGT(turno.abiertoEn)}` : 'Caja cerrada'}
        accion={turno && <Link href={RUTA_VENDER} className={ACCION_CABECERA}><ShoppingCart size={18} aria-hidden /> Ir a vender</Link>}
        numeros={turno ? numerosDe(turno, irALista) : []} />
      <BarraPestanasCaja activa={pestana} verTurnos={verTurnos} verCuentas={props.verCuentas} pendientes={resumen.porCuadrar.length} onElegir={setPestana} />
      <div id={idPanelCaja(pestana)} role="tabpanel" aria-labelledby={idTabCaja(pestana)} className="flex flex-col gap-5">
        <CuerpoPestanas props={props} pestana={pestana} turno={turno} verTurnos={verTurnos} verVentas={verVentas} verArqueos={verArqueos}
          listaRef={listaRef} onCuadrar={cuadrar} onHoja={abrirHoja} />
      </div>
      <ModalesCaja hoja={hoja} companyId={props.companyId} nombreCaja={caja.nombre} empresa={props.empresa} turno={turno}
        puedeAnular={props.puedeAnular} ocupado={props.ocupado} errorAccion={props.errorAccion} onAbrir={props.onAbrir}
        onMoverEfectivo={props.onMoverEfectivo} onCerrarCaja={props.onCerrarCaja} onAnularVenta={anular}
        onElegirAbono={(id) => router.push(rutaAbonarCliente(id))} onCambiarHoja={abrirHoja} onCerrarHoja={cerrarHoja} />
    </div>
  );
}
