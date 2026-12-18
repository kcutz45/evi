/**
 * PasoPagoInstante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso «Pago» de la Compra al instante: elegir si se pagó
 *            todo, una parte o quedó a crédito; seleccionar cuenta de
 *            origen (caja, efectivo en calle o banco), medio, referencia
 *            y vencimiento del saldo si aplica.
 *
 * POR QUÉ EXISTE: Punto 80 de docs/ANTIGRAVITY_TAREAS.md. Evita separar
 *            la compra en dos pantallas y en celular no se amontona.
 *
 * DEPENDE DE: components/ui/Input.tsx, lib/compraInstante.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/compraInstante/FlujoCompraInstante.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, Banknote, CreditCard, Wallet } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import {
  calcularTotalesInstante,
  metodosCuentaInstante,
  TEXTO_METODO_INSTANTE,
  type CuentaInstante,
  type DatosCompraInstante,
  type MetodoPagoInstante,
  type ModalidadPagoInstante,
} from '@/lib/compraInstante';
import { formatCurrency } from '@/lib/formatCurrency';

interface PasoPagoInstanteProps {
  datos: DatosCompraInstante;
  onCambiar: (parcial: Partial<DatosCompraInstante>) => void;
}

const OPCIONES_MODALIDAD: { valor: ModalidadPagoInstante; titulo: string; ayuda: string }[] = [
  { valor: 'contado', titulo: 'Sí, todo', ayuda: 'Sale pagada por completo hoy.' },
  { valor: 'parcial', titulo: 'Sí, una parte', ayuda: 'Abonás hoy y queda saldo pendiente.' },
  { valor: 'credito', titulo: 'No, quedó a crédito', ayuda: 'Se anota como cuenta por pagar.' },
];

function SelectorCuentas({
  cuentas,
  elegidaId,
  onElegir,
}: {
  cuentas: CuentaInstante[];
  elegidaId: string;
  onElegir: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">¿De qué cuenta salió el dinero?</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {cuentas.map((c) => {
          const activa = c.id === elegidaId;
          const cerrada = c.tipo === 'caja' && c.cajaAbierta === false;
          const Icon = c.tipo === 'banco' ? CreditCard : c.tipo === 'caja' ? Banknote : Wallet;
          return (
            <button key={c.id} type="button" aria-pressed={activa} onClick={() => onElegir(c.id)}
              className={cn('flex min-h-11 items-start gap-2.5 rounded-tile p-3 text-left ring-1 transition-colors',
                activa ? 'bg-primary-soft/60 ring-2 ring-primary' : 'bg-light/70 ring-line hover:bg-track')}>
              <span className={cn('grid size-8 flex-none place-items-center rounded-tile',
                cerrada ? 'bg-gold-soft text-gold-ink' : activa ? 'bg-primary text-white' : 'bg-surface text-muted')}>
                <Icon size={16} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-dark">{c.nombre}</span>
                <span className={cn('block text-xs', cerrada ? 'font-medium text-gold-ink' : 'text-muted')}>
                  {cerrada ? 'Caja cerrada' : c.tipo === 'caja' ? 'Turno abierto' : c.tipo === 'efectivo_calle' ? 'Efectivo en calle' : 'Cuenta bancaria'}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SelectorMetodos({
  metodos,
  elegido,
  onElegir,
}: {
  metodos: MetodoPagoInstante[];
  elegido: MetodoPagoInstante;
  onElegir: (m: MetodoPagoInstante) => void;
}) {
  if (metodos.length <= 1) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Medio de pago</p>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {metodos.map((m) => (
          <button key={m} type="button" aria-pressed={m === elegido} onClick={() => onElegir(m)}
            className={cn('min-h-11 rounded-tile px-3.5 text-sm font-medium ring-1 transition-colors lg:min-h-9',
              m === elegido ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
            {TEXTO_METODO_INSTANTE[m]}
          </button>
        ))}
      </div>
    </div>
  );
}

function CamposParcialYCredito({
  datos,
  saldoPendiente,
  onCambiar,
}: {
  datos: DatosCompraInstante;
  saldoPendiente: number;
  onCambiar: (parcial: Partial<DatosCompraInstante>) => void;
}) {
  if (datos.modalidadPago === 'contado') return null;
  return (
    <div className="grid grid-cols-1 gap-3 rounded-tile bg-light/80 p-3.5 ring-1 ring-line sm:grid-cols-2">
      {datos.modalidadPago === 'parcial' && (
        <div className="flex flex-col gap-1">
          <Input label="¿Cuánto pagaste ahora? (Q)" inputMode="decimal" value={datos.montoPagado}
            onChange={(e) => onCambiar({ montoPagado: e.target.value })} placeholder="Ej. 1000.00" />
          <p className="tabular text-xs font-medium text-muted">
            Saldo por pagar: <strong className="text-dark">{formatCurrency(saldoPendiente)}</strong>
          </p>
        </div>
      )}
      <Input type="date" label="¿Cuándo vence el saldo?" value={datos.fechaVencimiento}
        onChange={(e) => onCambiar({ fechaVencimiento: e.target.value })} />
    </div>
  );
}

function BloqueModalidad({ modalidad, onElegir }: { modalidad: ModalidadPagoInstante; onElegir: (m: ModalidadPagoInstante) => void }) {
  return (
    <div role="radiogroup" aria-label="Modalidad de pago" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {OPCIONES_MODALIDAD.map((op) => {
        const activa = modalidad === op.valor;
        return (
          <button key={op.valor} type="button" role="radio" aria-checked={activa} onClick={() => onElegir(op.valor)}
            className={cn('flex min-h-11 flex-col gap-0.5 rounded-tile p-3.5 text-left ring-1 transition-colors',
              activa ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-dark ring-line hover:bg-light')}>
            <span className="text-sm font-semibold">{op.titulo}</span>
            <span className={cn('text-xs', activa ? 'opacity-85' : 'text-muted')}>{op.ayuda}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PasoPagoInstante({ datos, onCambiar }: PasoPagoInstanteProps) {
  const totales = calcularTotalesInstante(datos);
  const cuenta = datos.cuentas.find((c) => c.id === datos.cuentaId);
  const metodos = metodosCuentaInstante(cuenta);
  const cajaCerrada = datos.modalidadPago !== 'credito' && cuenta?.tipo === 'caja' && cuenta.cajaAbierta === false;

  const elegirCuenta = (cuentaId: string) => {
    const nueva = datos.cuentas.find((c) => c.id === cuentaId);
    const validos = metodosCuentaInstante(nueva);
    onCambiar({ cuentaId, metodo: validos.includes(datos.metodo) ? datos.metodo : validos[0] ?? 'efectivo' });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-dark">¿Pagaste esta compra ahora?</h2>
          <p className="text-sm text-muted">Registrá si se pagó de contado, en parte o si queda a crédito.</p>
        </div>
        <span className="tabular rounded-tile bg-light px-3 py-1.5 text-sm font-semibold text-dark ring-1 ring-line">Total: {formatCurrency(totales.total)}</span>
      </div>
      <BloqueModalidad modalidad={datos.modalidadPago} onElegir={(modalidadPago) => onCambiar({ modalidadPago })} />
      {datos.modalidadPago !== 'credito' && (
        <div className="flex flex-col gap-4">
          <SelectorCuentas cuentas={datos.cuentas} elegidaId={datos.cuentaId} onElegir={elegirCuenta} />
          {cajaCerrada && (
            <p role="alert" className="flex items-start gap-2 rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden />
              <span>La caja está cerrada: abrí un turno en Caja o elegí otra cuenta (efectivo que llevabas o banco).</span>
            </p>
          )}
          <SelectorMetodos metodos={metodos} elegido={datos.metodo} onElegir={(metodo) => onCambiar({ metodo })} />
          {datos.metodo !== 'efectivo' && <Input label="Número de boleta, transferencia o autorización" value={datos.referencia} onChange={(e) => onCambiar({ referencia: e.target.value })} placeholder="Ej. BO-98412" />}
        </div>
      )}
      <CamposParcialYCredito datos={datos} saldoPendiente={totales.saldoPendiente} onCambiar={onCambiar} />
    </div>
  );
}
