/**
 * OpcionesFaltante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las tres salidas de un faltante, cada una con lo que pasa con el dinero, y los
 *            datos que pide la elegida (nota de crédito o cuenta).
 *
 * POR QUÉ EXISTE: Antes de guardar se ve si baja la deuda, queda a favor, entra a una cuenta o se pierde.
 *
 * DEPENDE DE: lib/faltantes.ts, components/ui (CampoSelect, Input)
 * USADO EN:   components/erp/compras/faltantes/HojaFaltantes.tsx
 * ---------------------------------------------------------------
 */
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import type { FormaFaltantes } from '@/hooks/useFaltantes';
import { cn } from '@/lib/cn';
import { impedimento, NOMBRE_FORMA, RESPUESTAS_POR_RUBRO, type MontosFaltante, type RespuestaFaltante } from '@/lib/faltantes';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Rubro } from '@/types/erp';
import { CifraTabla } from '../../CifraTabla';

function efecto(como: RespuestaFaltante, m: MontosFaltante): string {
  if (como === 'despues') return 'Continúa en Por recibir. La deuda no cambia.';
  if (como === 'dinero') return 'Ingreso a caja o banco.';
  if (como === 'perdida') return 'Se registra como pérdida. La deuda no cambia.';
  if (m.aFavor <= 0) return 'Reduce el saldo pendiente de esta compra.';
  if (m.bajaDeuda <= 0) return 'Queda a su favor para otra compra.';
  return `Reduce ${formatCurrency(m.bajaDeuda)} del saldo y quedan ${formatCurrency(m.aFavor)} a su favor.`;
}

function Opcion({ como, f }: { como: RespuestaFaltante; f: FormaFaltantes }) {
  const no = impedimento(como, f.montos);
  const elegida = f.datos.como === como;
  return (
    <label className={cn('flex items-center gap-3 px-3.5 py-3', no ? 'opacity-60' : 'cursor-pointer', elegida && 'bg-primary/10')}>
      <input type="radio" name="forma-faltante" checked={elegida} disabled={Boolean(no)} onChange={() => f.cambiar({ como })} className="size-4 flex-none accent-primary" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-dark">{NOMBRE_FORMA[como]}</span>
        <span className="block text-xs text-muted">{no ?? efecto(como, f.montos)}</span>
      </span>
      {como !== 'despues' && <span className="flex-none text-sm font-semibold text-dark"><CifraTabla monto={como === 'perdida' ? f.montos.costo : f.montos.reconoce} /></span>}
    </label>
  );
}

function DatosForma({ f }: { f: FormaFaltantes }) {
  const { datos, cuentas } = f;
  if (datos.como === 'dinero') {
    return (
      <CampoSelect label="Cuenta de destino" value={datos.cuentaId} onChange={(cuentaId) => f.cambiar({ cuentaId })} error={f.errorCuentas ?? undefined}
        opciones={[{ valor: '', texto: 'Elija la cuenta' }, ...cuentas.map((c) => ({ valor: c.id, texto: c.nombre }))]} />
    );
  }
  if (datos.como !== 'descuento') return null;
  return (
    <div className="grid grid-cols-2 gap-3">
      <Input label="Nota de crédito: serie" value={datos.serie} maxLength={40} placeholder="Opcional" onChange={(e) => f.cambiar({ serie: e.target.value })} />
      <Input label="Número" value={datos.numero} maxLength={60} placeholder="Opcional" onChange={(e) => f.cambiar({ numero: e.target.value })} />
    </div>
  );
}

export function OpcionesFaltante({ f, rubro }: { f: FormaFaltantes; rubro: Rubro }) {
  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-dark">Resolución del proveedor</legend>
        <div className="divide-y divide-line overflow-hidden rounded-tile ring-1 ring-line">
          {RESPUESTAS_POR_RUBRO[rubro].map((como) => <Opcion key={como} como={como} f={f} />)}
        </div>
      </fieldset>
      <DatosForma f={f} />
    </>
  );
}
