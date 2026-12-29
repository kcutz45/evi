/**
 * WidgetsDinero.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Caja y Bancos, cada uno por su lado, y lo que se debe o le
 *            deben al negocio.
 *
 * POR QUÉ EXISTE: El dueño pidió Caja y Bancos «totalmente separados»
 *            (28-dic-2026). El efectivo del turno abierto se menciona, pero
 *            no se suma: ya forma parte del saldo del cajón.
 *
 * DEPENDE DE: lib/panelBloques.ts, ../MarcoBloquePanel.tsx, ./TarjetaChica.tsx
 * USADO EN:   ./PintarWidget.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { HandCoins, Landmark, Receipt, Wallet } from 'lucide-react';
import { useMonto } from '@/hooks/useMontosOcultos';
import { cn } from '@/lib/cn';
import type { DineroPanel } from '@/lib/panelBloques';
import type { TareasDeHoy } from '@/lib/panelHoy';
import { RUTA_BANCOS, RUTA_CLIENTES, RUTA_CUENTAS_DINERO, RUTA_POR_PAGAR } from '@/lib/routes';
import type { TamanoWidget } from '@/lib/widgetsPanel';
import { MarcoBloquePanel } from '../MarcoBloquePanel';
import { TarjetaChica } from './TarjetaChica';

type Cuentas = DineroPanel['cuentas'];
const sumar = (cuentas: Cuentas) => cuentas.reduce((t, c) => t + c.saldo, 0);
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

function ListaSaldos({ cuentas }: { cuentas: Cuentas }) {
  const monto = useMonto();
  return (
    <ul className="divide-y divide-line">
      {cuentas.map((c) => (
        <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
          <span className="min-w-0 truncate font-medium text-dark">{c.nombre}</span>
          <span className={cn('tabular flex-none font-semibold', c.saldo < 0 ? 'text-gold-ink' : 'text-dark')}>{monto(c.saldo)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Total({ total }: { total: number }) {
  const monto = useMonto();
  return <p className="tabular text-2xl font-semibold leading-tight tracking-tight text-dark md:text-3xl">{monto(total)}</p>;
}

export function WidgetCaja({ dinero, tamano }: { dinero: DineroPanel; tamano: TamanoWidget }) {
  const monto = useMonto();
  const cuentas = dinero.cuentas.filter((c) => c.tipo === 'efectivo');
  const turno = dinero.cajaAbierta;
  const detalle = turno ? `${monto(turno.esperado)} en el turno abierto` : 'Sin turno abierto';
  if (tamano === 'chico') return <TarjetaChica titulo="Caja" valor={monto(sumar(cuentas))} detalle={detalle} Icon={Wallet} href={RUTA_CUENTAS_DINERO} />;
  return (
    <MarcoBloquePanel titulo="Caja" detalle={detalle} enlace={{ href: RUTA_CUENTAS_DINERO }}>
      <Total total={sumar(cuentas)} />
      <ListaSaldos cuentas={cuentas} />
    </MarcoBloquePanel>
  );
}

export function WidgetBancos({ dinero, tamano }: { dinero: DineroPanel; tamano: TamanoWidget }) {
  const monto = useMonto();
  const cuentas = dinero.cuentas.filter((c) => c.tipo !== 'efectivo');
  const detalle = cuentas.length === 0 ? 'Registre una cuenta' : cuantos(cuentas.length, 'cuenta', 'cuentas');
  if (tamano === 'chico') return <TarjetaChica titulo="Bancos" valor={monto(sumar(cuentas))} detalle={detalle} Icon={Landmark} href={RUTA_BANCOS} />;
  return (
    <MarcoBloquePanel titulo="Bancos" detalle={detalle} enlace={{ href: RUTA_BANCOS }}>
      <Total total={sumar(cuentas)} />
      <ListaSaldos cuentas={cuentas} />
    </MarcoBloquePanel>
  );
}

export function Renglones({ datos }: { datos: [string, string][] }) {
  return (
    <dl className="divide-y divide-line">
      {datos.map(([que, cuanto]) => (
        <div key={que} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
          <dt className="min-w-0 text-muted">{que}</dt><dd className="tabular flex-none font-semibold text-dark">{cuanto}</dd>
        </div>
      ))}
    </dl>
  );
}

export function WidgetPorPagar({ t, tamano }: { t: TareasDeHoy; tamano: TamanoWidget }) {
  const monto = useMonto();
  const vencidas = t.pagos_vencidos ?? 0;
  const semana = t.pagos_semana_monto ?? 0;
  const detalle = vencidas > 0 ? cuantos(vencidas, 'factura vencida', 'facturas vencidas') : semana > 0 ? `${monto(semana)} esta semana` : 'Nada esta semana';
  if (tamano === 'chico') return <TarjetaChica titulo="Saldo por pagar" valor={monto(t.deuda_total ?? 0)} detalle={detalle} atender={vencidas > 0} Icon={Receipt} href={RUTA_POR_PAGAR} />;
  return (
    <MarcoBloquePanel titulo="Saldo por pagar" detalle="Lo que debe a proveedores" enlace={{ href: RUTA_POR_PAGAR }}>
      <Total total={t.deuda_total ?? 0} />
      <Renglones datos={[['Esta semana', monto(semana)], ['Facturas vencidas', String(vencidas)]]} />
    </MarcoBloquePanel>
  );
}

export function WidgetPorCobrar({ t, tamano }: { t: TareasDeHoy; tamano: TamanoWidget }) {
  const monto = useMonto();
  const vencidos = t.cobros_vencidos ?? 0;
  const detalle = vencidos > 0 ? cuantos(vencidos, 'plazo vencido', 'plazos vencidos') : 'Ningún plazo vencido';
  if (tamano === 'chico') return <TarjetaChica titulo="Por cobrar" valor={monto(t.fiado_total ?? 0)} detalle={detalle} atender={vencidos > 0} Icon={HandCoins} href={RUTA_CLIENTES} />;
  return (
    <MarcoBloquePanel titulo="Por cobrar" detalle="Lo que le deben los clientes" enlace={{ href: RUTA_CLIENTES }}>
      <Total total={t.fiado_total ?? 0} />
      <Renglones datos={[['Vencido', monto(t.cobros_vencidos_monto ?? 0)], ['Clientes con plazo vencido', String(vencidos)]]} />
    </MarcoBloquePanel>
  );
}
