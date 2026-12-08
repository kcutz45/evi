/**
 * ListasCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las dos listas del estado de cuenta: las ventas fiadas que
 *            faltan de pagar (la más vieja arriba, que es la que se paga
 *            primero) y los últimos abonos.
 *
 * POR QUÉ EXISTE: Para que el cliente vea en el celular de la tienda qué
 *            debe y a qué ventas fue cada abono.
 *
 * DEPENDE DE: lib/fiado.ts, lib/formatCurrency.ts, types/clientes.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
import { estaVencida, fechaCuenta, FORMAS_PAGO } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Abono, VentaPendiente } from '@/types/clientes';

const SECCION = 'flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line md:p-5';
const FILA = 'flex items-start justify-between gap-3 border-t border-line pt-3 first:border-t-0 first:pt-0';

function Venta({ v }: { v: VentaPendiente }) {
  const vencida = estaVencida(v.vence);
  return (
    <li className={FILA}>
      <div className="min-w-0">
        <p className="font-medium text-dark">Venta {v.numero ?? 'sin número'}</p>
        <p className="text-sm text-muted">
          {v.fecha ? fechaCuenta(v.fecha) : ''}
          {v.vence && <span className={vencida ? 'font-medium text-gold-ink' : ''}> · {vencida ? 'venció' : 'vence'} {fechaCuenta(v.vence)}</span>}
        </p>
        {v.pagado > 0 && <p className="tabular text-xs text-muted">De {formatCurrency(v.total)}, ya abonó {formatCurrency(v.pagado)}</p>}
      </div>
      <p className="tabular flex-none font-semibold text-dark">{formatCurrency(v.pendiente)}</p>
    </li>
  );
}

export function VentasPendientes({ ventas }: { ventas: VentaPendiente[] }) {
  return (
    <section className={SECCION} aria-labelledby="titulo-debe">
      <h2 id="titulo-debe" className="text-base font-semibold text-dark">Lo que debe</h2>
      {ventas.length === 0 ? <p className="text-sm text-muted">No debe nada: está al día.</p>
        : <ul className="flex flex-col gap-3">{ventas.map((v) => <Venta key={v.id} v={v} />)}</ul>}
    </section>
  );
}

const nombreForma = (f: string | null) => FORMAS_PAGO.find((x) => x.valor === f)?.texto ?? f ?? '';

function FilaAbono({ a }: { a: Abono }) {
  const ventas = a.ventas.map((v) => v.numero).filter(Boolean).join(', ');
  return (
    <li className={FILA}>
      <div className="min-w-0">
        <p className="font-medium text-dark">{fechaCuenta(a.fecha)}{a.forma && <span className="font-normal text-muted"> · {nombreForma(a.forma)}</span>}</p>
        {ventas && <p className="text-sm text-muted">A {a.ventas.length === 1 ? 'la venta' : 'las ventas'} {ventas}</p>}
        {a.referencia && <p className="text-xs text-muted">Ref. {a.referencia}</p>}
      </div>
      {a.monto !== null && <p className="tabular flex-none font-semibold text-mint-dark">{formatCurrency(a.monto)}</p>}
    </li>
  );
}

export function ListaAbonos({ abonos, veMontos }: { abonos: Abono[]; veMontos: boolean }) {
  return (
    <section className={SECCION} aria-labelledby="titulo-abonos">
      <h2 id="titulo-abonos" className="text-base font-semibold text-dark">Abonos</h2>
      {!veMontos && abonos.length > 0 && <p className="text-xs text-muted">Los montos los ve quien supervisa la caja.</p>}
      {abonos.length === 0 ? <p className="text-sm text-muted">Todavía no ha abonado.</p>
        : <ul className="flex flex-col gap-3">{abonos.map((a) => <FilaAbono key={a.id} a={a} />)}</ul>}
    </section>
  );
}
