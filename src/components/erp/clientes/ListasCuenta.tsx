/**
 * ListasCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las dos listas del estado de cuenta: ventas con saldo
 *            pendiente (la más vieja arriba, que se paga primero) y
 *            últimos abonos registrados.
 *
 * POR QUÉ EXISTE: Para que en el teléfono se entienda de un vistazo qué
 *            debe el cliente, cuánto ha abonado y a qué ventas aplicó.
 *
 * DEPENDE DE: components/ui/Badge, lib/fiado.ts, lib/formatCurrency.ts,
 *             types/clientes.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { VacioErp } from '@/components/erp/VacioErp';
import { Badge } from '@/components/ui/Badge';
import { estaVencida, fechaCuenta, FORMAS_PAGO } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Abono, VentaPendiente } from '@/types/clientes';

const SECCION = 'flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5';
const FILA = 'flex items-start justify-between gap-3 border-t border-line pt-3 first:border-t-0 first:pt-0';

function Venta({ v }: { v: VentaPendiente }) {
  const vencida = estaVencida(v.vence);
  return (
    <li className={FILA}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="text-sm font-semibold text-dark">Venta {v.numero ?? 'sin número'}</p>
          {vencida && <Badge tone="gold">Vencida</Badge>}
        </div>
        <p className="mt-0.5 text-xs text-muted">
          {v.fecha ? fechaCuenta(v.fecha) : ''}
          {v.vence && <span className={vencida ? 'font-medium text-gold-ink' : ''}> · {vencida ? 'venció' : 'vence'} {fechaCuenta(v.vence)}</span>}
        </p>
        {v.pagado > 0 && (
          <p className="tabular mt-0.5 text-xs text-muted">De {formatCurrency(v.total)} · abonado {formatCurrency(v.pagado)}</p>
        )}
      </div>
      <p className="flex-none text-base font-semibold text-dark"><CifraTabla monto={v.pendiente} /></p>
    </li>
  );
}

export function VentasPendientes({ ventas }: { ventas: VentaPendiente[] }) {
  return (
    <section className={SECCION} aria-labelledby="titulo-debe">
      <div className="flex items-center justify-between gap-2">
        <h2 id="titulo-debe" className="text-base font-semibold text-dark">Ventas por cobrar</h2>
        {ventas.length > 0 && <Badge tone="neutral">{ventas.length}</Badge>}
      </div>
      {ventas.length === 0 ? <VacioErp compacto mensaje="No tiene ventas por cobrar." />
        : <ul className="flex flex-col gap-3">{ventas.map((v) => <Venta key={v.id} v={v} />)}</ul>}
    </section>
  );
}

const nombreForma = (f: string | null) => FORMAS_PAGO.find((x) => x.valor === f)?.texto ?? f ?? '';

function FilaAbono({ a }: { a: Abono }) {
  const ventas = a.ventas.map((v) => v.numero).filter(Boolean).join(', ');
  return (
    <li className={FILA}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-dark">
          {fechaCuenta(a.fecha)}
          {a.forma && <span className="font-normal text-muted"> · {nombreForma(a.forma)}</span>}
        </p>
        {ventas && (
          <p className="mt-0.5 text-xs text-muted">Aplicado a {a.ventas.length === 1 ? 'venta' : 'ventas'} {ventas}</p>
        )}
        {a.referencia && <p className="mt-0.5 text-xs text-muted">Ref. {a.referencia}</p>}
      </div>
      {a.monto !== null
        ? <p className="flex-none text-sm font-semibold text-mint-dark"><CifraTabla monto={a.monto} prefijo="+" /></p>
        : <Badge tone="neutral">Registrado</Badge>}
    </li>
  );
}

export function ListaAbonos({ abonos, veMontos }: { abonos: Abono[]; veMontos: boolean }) {
  return (
    <section className={SECCION} aria-labelledby="titulo-abonos">
      <div className="flex items-center justify-between gap-2">
        <h2 id="titulo-abonos" className="text-base font-semibold text-dark">Abonos</h2>
        {abonos.length > 0 && <Badge tone="neutral">{abonos.length}</Badge>}
      </div>
      {!veMontos && abonos.length > 0 && (
        <p className="rounded-tile bg-light px-3 py-2 text-xs text-muted ring-1 ring-line">
          Los montos solo los ve quien supervisa la caja.
        </p>
      )}
      {abonos.length === 0 ? <VacioErp compacto mensaje="Sin abonos registrados." />
        : <ul className="flex flex-col gap-3">{abonos.map((a) => <FilaAbono key={a.id} a={a} />)}</ul>}
    </section>
  );
}
