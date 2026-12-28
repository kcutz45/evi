/**
 * CreditoFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Sección Crédito del cliente: qué ventas debe y hasta cuánto se le fía.
 *
 * POR QUÉ EXISTE: El dueño (27-dic-2026) pidió los créditos juntos y aparte de los datos.
 *
 * DEPENDE DE: ficha/TarjetaDatos.tsx, ListasCuenta.tsx, types/clientes.ts
 * USADO EN:   PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
import { enPlural } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import type { EstadoCuenta } from '@/types/clientes';
import { TarjetaDatos } from '../../ficha/TarjetaDatos';
import { VentasPendientes } from '../ListasCuenta';

export function CreditoFicha({ estado, onCredito }: { estado: EstadoCuenta; onCredito?: () => void }) {
  const c = estado.cliente;
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
      <VentasPendientes ventas={estado.pendientes} />
      {/* Límite, plazo y bloqueo solo los cambia el Dueño. */}
      <TarjetaDatos titulo="Crédito autorizado" onEditar={onCredito} renglones={[
        ['Estado', c.bloqueado ? 'Bloqueado' : c.limite > 0 ? 'Activo' : 'Sin crédito'],
        ['Límite', formatCurrency(c.limite)],
        ['Plazo para pagar', c.dias > 0 ? `${c.dias} ${enPlural(c.dias, 'día')}` : 'Sin plazo fijo'],
      ]} />
    </div>
  );
}
