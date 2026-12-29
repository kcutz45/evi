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
 *             HojaCerrarCaja, TurnosPorCuadrar, PantallaCuentas,
 *             ContenidoTurno
 * USADO EN:   app/(erp)/caja/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Ban, Printer, Receipt, ShoppingCart, Wallet } from 'lucide-react';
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
import { PanelTransferencias, type PanelTransferenciasProps } from '../transferencias/PanelTransferencias';
import { PantallaCuentas } from '../PantallaCuentas';
import { BarraPestanasCaja, idPanelCaja, idTabCaja, type PestanaCaja } from './BarraPestanasCaja';
import { ContenidoTurno } from './ContenidoTurno';
import { ModalesCaja, type HojaCaja } from './ModalesCaja';
import { PanelArqueosCaja } from './PanelArqueosCaja';
import { PanelVentasCaja } from './PanelVentasCaja';

interface PantallaCajaProps {
  companyId: string;
  empresa: EmpresaTicket;
  resumen: ResumenCaja;
  isLoading: boolean;
  error: string | null;
  onReintentar: () => void;
  ocupado: boolean;
  errorAccion: string | null;
  /** El último movimiento no se guardó porque la caja no alcanza. */
  sinFondos: boolean;
  onLimpiarError: () => void;
  onAbrir: (conteo: Conteo) => Promise<boolean>;
  onMoverEfectivo: (mov: MovimientoCajaValido) => Promise<boolean>;
  onCerrarCaja: (conteo: Conteo) => Promise<CierreCaja | null>;
  onCuadrar: (turnoId: string) => Promise<boolean>;
  onAnularVenta: (ventaId: string, motivo: string) => Promise<boolean>;
  verCuentas: boolean;
  verTurnos: boolean;
  puedeAnular: boolean;
  puedeCobrar: boolean;
  esDueno: boolean;
  /** null si quien entra no revisa transferencias. */
  transferencias: PanelTransferenciasProps | null;
}

// Cierre a ciegas: la base manda el total vendido en null a quien no supervisa el turno
// (42_resumen_turno_a_ciegas.sql); la pantalla además pide supervisar, por si la base es vieja.
// Con todo en efectivo, fondo + vendido sería el esperado.
function numerosDe(turno: TurnoCaja, irALista: () => void, supervisa: boolean): NumeroCabecera[] {
  const { total } = turno;
  const vendido: NumeroCabecera[] = total === null || !supervisa ? [] : [{ Icon: Wallet, valor: formatCurrency(total), texto: 'vendido en el turno', onClick: irALista }];
  return [
    { Icon: Receipt, valor: String(turno.ventas), texto: turno.ventas === 1 ? 'venta' : 'ventas', onClick: irALista },
    ...vendido,
    { Icon: Ban, valor: String(turno.anuladas), texto: turno.anuladas === 1 ? 'anulada' : 'anuladas', alerta: turno.anuladas > 0, onClick: irALista },
  ];
}

function CuerpoPestanas({ props, pestana, turno, verTurnos, verVentas, verArqueos, listaRef, onCuadrar, onHoja }: {
  props: PantallaCajaProps; pestana: PestanaCaja; turno: TurnoCaja | null; verTurnos: boolean;
  verVentas: number; verArqueos: number; listaRef: React.RefObject<HTMLElement>;
  onCuadrar: (id: string) => Promise<boolean>; onHoja: (h: HojaCaja) => void;
}) {
  if (pestana === 'turno') return <ContenidoTurno turno={turno} listaRef={listaRef} puedeAnular={props.puedeAnular}
    puedeCobrar={props.puedeCobrar} onHoja={onHoja} />;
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
  if (pestana === 'transferencias' && props.transferencias) return <PanelTransferencias {...props.transferencias} />;
  if (pestana === 'cuentas' && props.verCuentas) return <PantallaCuentas companyId={props.companyId} clase="caja" embebida />;
  return null;
}

function ErrorCaja({ error, onReintentar }: { error: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
      <p className="font-semibold">{error}</p><Button variant="soft" onClick={onReintentar}>Reintentar</Button>
    </div>
  );
}

function AccionesCaja({ abierta, onImpresora }: { abierta: boolean; onImpresora: () => void }) {
  return (
    <div className="flex items-center gap-2">
      {abierta && <Link href={RUTA_VENDER} className={`${ACCION_CABECERA} flex-1 sm:order-last`}><ShoppingCart size={18} aria-hidden /> Ir a vender</Link>}
      <Button variant="soft" icon={<Printer size={16} aria-hidden />} onClick={onImpresora}>Impresora</Button>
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
  if (!caja) return <EstadoErp tipo="sin-empresa" titulo="Esta empresa no tiene caja configurada" mensaje="Solicite al dueño que configure la caja." />;
  const irALista = () => { setPestana('turno'); window.setTimeout(() => listaRef.current?.scrollIntoView({ behavior: 'smooth' })); };
  const verTurnos = props.verTurnos || resumen.porCuadrar.length > 0;

  return (
    <div className="flex flex-col gap-3 md:gap-4 lg:gap-5">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={Wallet} titulo="Caja" detalle={caja.nombre}
        frase={turno ? `Turno activo desde ${diaDeMarcaGT(turno.abiertoEn).toLowerCase()} a las ${horaGT(turno.abiertoEn)}` : 'Caja cerrada'}
        accion={<AccionesCaja abierta={turno !== null} onImpresora={() => abrirHoja({ tipo: 'impresora' })} />}
        numeros={turno ? numerosDe(turno, irALista, verTurnos) : []} />
      <BarraPestanasCaja activa={pestana} verTurnos={verTurnos} verCuentas={props.verCuentas} pendientes={resumen.porCuadrar.length}
        porConfirmar={props.transferencias ? props.transferencias.cola.porConfirmar.length : null} onElegir={setPestana} />
      <div id={idPanelCaja(pestana)} role="tabpanel" aria-labelledby={idTabCaja(pestana)} className="flex flex-col gap-3 md:gap-4 lg:gap-5">
        <CuerpoPestanas props={props} pestana={pestana} turno={turno} verTurnos={verTurnos} verVentas={verVentas} verArqueos={verArqueos}
          listaRef={listaRef} onCuadrar={cuadrar} onHoja={abrirHoja} />
      </div>
      <ModalesCaja hoja={hoja} companyId={props.companyId} nombreCaja={caja.nombre} cuentaId={caja.cuentaId} sinFondos={props.sinFondos} empresa={props.empresa} turno={turno}
        puedeAnular={props.puedeAnular} ocupado={props.ocupado} errorAccion={props.errorAccion} onAbrir={props.onAbrir}
        onMoverEfectivo={props.onMoverEfectivo} onCerrarCaja={props.onCerrarCaja} onAnularVenta={anular}
        onElegirAbono={(id) => router.push(rutaAbonarCliente(id))} onCambiarHoja={abrirHoja} onCerrarHoja={cerrarHoja} />
    </div>
  );
}
