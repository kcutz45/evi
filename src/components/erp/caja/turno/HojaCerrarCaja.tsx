/**
 * HojaCerrarCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente amplia en 3 pasos para cerrar caja a
 *            ciegas: 1) Contar billetes y monedas sin ver lo esperado,
 *            2) Confirmar el conteo en tabla contable, 3) Ver resultado
 *            (esperado, contado y diferencia en menta o dorado).
 *
 * POR QUÉ EXISTE: Parte E (docs/ERP_VENTAS.md §5). Cierre a ciegas real:
 *            el servidor solo devuelve lo esperado después de guardar el
 *            conteo del cajero.
 *
 * DEPENDE DE: Hoja, Button, MontoGrande, ContadorBilletes, useConteo,
 *             lib/movimientoCaja.ts, lib/conteoCaja.ts
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { useConteo } from '@/hooks/useConteo';
import { cn } from '@/lib/cn';
import { DENOMINACIONES_Q } from '@/lib/constants';
import { nombreDenominacion, subtotalConteo } from '@/lib/conteoCaja';
import { formatCifra, formatCurrency } from '@/lib/formatCurrency';
import { estadoDiferenciaCaja } from '@/lib/movimientoCaja';
import type { CierreCaja } from '@/lib/ventaSchemas';
import type { Conteo } from '@/types/ventas';
import { ContadorBilletes } from './ContadorBilletes';

interface HojaCerrarCajaProps {
  nombreCaja: string;
  cerrando: boolean;
  error: string | null;
  onCerrarCaja: (conteo: Conteo) => Promise<CierreCaja | null>;
  onCerrar: () => void;
}

function FilaConteo({ texto, monto, total = false }: { texto: string; monto: number; total?: boolean }) {
  return (
    <li className={cn('grid grid-cols-[1fr_auto_8rem] items-baseline gap-x-3 tabular',
      total ? 'mt-1 border-t-2 border-current pt-2 text-xl font-semibold' : 'text-base font-medium')}>
      <span>{texto}</span><span>Q</span><span className="text-right">{formatCifra(monto)}</span>
    </li>
  );
}

function PasoConfirmar({ nombreCaja, conteo, total }: { nombreCaja: string; conteo: Conteo; total: number }) {
  const contadas = DENOMINACIONES_Q.filter((d) => (conteo[d] ?? 0) > 0);
  return (
    <div className="flex flex-col gap-4 rounded-card bg-light p-5 ring-1 ring-line">
      <p className="text-lg font-semibold text-dark">
        {total > 0 ? `¿Confirmás el conteo de ${formatCurrency(total)} en ${nombreCaja}?` : `¿Confirmás cerrar ${nombreCaja} con Q0.00 en efectivo?`}
      </p>
      {contadas.length > 0 && (
        <ul className="flex w-full flex-col gap-1 text-dark">
          {contadas.map((d) => <FilaConteo key={d} texto={`${conteo[d]} × ${nombreDenominacion(d)}`} monto={subtotalConteo(conteo, d)} />)}
          <FilaConteo texto="Total contado" monto={total} total />
        </ul>
      )}
      <p className="text-xs text-muted">Al confirmar se registra el cierre del turno. La diferencia la revisa quien cuadra la caja.</p>
    </div>
  );
}

// A ciegas: quien no supervisa la caja solo sabe que cerró y cuánto contó.
function ResultadoCiego({ contado, onListo }: { contado: number; onListo: () => void }) {
  return (
    <div className="flex flex-col gap-4 text-left">
      <div className="flex flex-col gap-1 rounded-card bg-mint-soft p-4 text-mint-dark ring-1 ring-mint-dark/20">
        <span className="inline-flex items-center gap-2 text-lg font-semibold"><CheckCircle2 size={20} aria-hidden /> Caja cerrada</span>
        <p className="text-xs opacity-90">Tu conteo quedó guardado. El gerente o el dueño revisa el cierre al cuadrar.</p>
      </div>
      <dl className="rounded-tile bg-light px-4 py-1 text-sm ring-1 ring-line">
        <div className="flex items-baseline justify-between py-2.5">
          <dt className="text-muted">Efectivo contado</dt>
          <dd className="tabular font-mono font-semibold text-dark">{formatCurrency(contado)}</dd>
        </div>
      </dl>
      <div className="flex justify-end">
        <Button variant="primary" size="lg" onClick={onListo} autoFocus>Listo</Button>
      </div>
    </div>
  );
}

function PasoResultado({ resultado, onListo }: { resultado: CierreCaja; onListo: () => void }) {
  const { comparativo } = resultado;
  if (!comparativo) return <ResultadoCiego contado={resultado.contado} onListo={onListo} />;
  const estado = estadoDiferenciaCaja(comparativo.diferencia);
  const Icon = estado.tono === 'mint' ? CheckCircle2 : AlertTriangle;
  return (
    <div className="flex flex-col gap-4 text-left">
      <div className={cn(
        'flex flex-col gap-1 rounded-card p-4 ring-1',
        estado.tono === 'mint' ? 'bg-mint-soft text-mint-dark ring-mint-dark/20' : 'bg-gold-soft text-gold-ink ring-gold-dark/25',
      )}>
        <span className="inline-flex items-center gap-2 text-lg font-semibold">
          <Icon size={20} aria-hidden /> {estado.etiqueta}
        </span>
        <p className="text-xs opacity-90">{estado.detalle}</p>
      </div>
      <dl className="divide-y divide-line rounded-tile bg-light px-4 py-1 text-sm ring-1 ring-line">
        <div className="flex items-baseline justify-between py-2.5">
          <dt className="text-muted">Saldo esperado</dt>
          <dd className="tabular font-mono font-semibold text-dark">{formatCurrency(comparativo.esperado)}</dd>
        </div>
        <div className="flex items-baseline justify-between py-2.5">
          <dt className="text-muted">Efectivo contado</dt>
          <dd className="tabular font-mono font-semibold text-dark">{formatCurrency(resultado.contado)}</dd>
        </div>
        <div className="flex items-baseline justify-between py-2.5">
          <dt className="font-medium text-dark">Diferencia</dt>
          <dd className={cn('tabular font-mono text-base font-semibold', estado.tono === 'mint' ? 'text-mint-dark' : 'text-gold-ink')}>
            {comparativo.diferencia > 0 ? `+${formatCurrency(comparativo.diferencia)}` : formatCurrency(comparativo.diferencia)}
          </dd>
        </div>
      </dl>
      <div className="flex justify-end">
        <Button variant="primary" size="lg" onClick={onListo} autoFocus>Listo</Button>
      </div>
    </div>
  );
}

function PieCierre({ paso, total, cerrando, onVolver }: { paso: 'contar' | 'confirmar'; total: number; cerrando: boolean; onVolver: () => void }) {
  return (
    <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-wrap items-center gap-3 border-t border-line bg-light px-5 py-4">
      <div className="mr-auto">
        <p className="text-xs font-medium text-muted">Total contado</p>
        <MontoGrande monto={total} className="text-3xl text-dark" />
      </div>
      {paso === 'confirmar' ? (
        <>
          <Button variant="ghost" onClick={onVolver} disabled={cerrando}>Volver a contar</Button>
          <Button type="submit" variant="primary" icon={<Lock size={16} aria-hidden />} disabled={cerrando}>
            {cerrando ? 'Cerrando…' : 'Sí, cerrar caja'}
          </Button>
        </>
      ) : (
        <Button type="submit" variant="primary" icon={<Lock size={16} aria-hidden />}>
          Revisar cierre ({formatCurrency(total)})
        </Button>
      )}
    </div>
  );
}

export function HojaCerrarCaja({ nombreCaja, cerrando, error, onCerrarCaja, onCerrar }: HojaCerrarCajaProps) {
  const { conteo, total, poner, sumar } = useConteo();
  const [paso, setPaso] = useState<'contar' | 'confirmar' | 'resultado'>('contar');
  const [resultado, setResultado] = useState<CierreCaja | null>(null);
  const confirmar = async () => {
    const res = await onCerrarCaja(conteo);
    if (res) { setResultado(res); setPaso('resultado'); }
  };
  if (paso === 'resultado' && resultado) {
    return (
      <Hoja titulo="Caja cerrada" subtitulo="El turno quedó cerrado y listo para cuadrar." onCerrar={onCerrar}>
        <PasoResultado resultado={resultado} onListo={onCerrar} />
      </Hoja>
    );
  }
  const enviar = () => { if (paso === 'confirmar') void confirmar(); else setPaso('confirmar'); };
  return (
    <Hoja tamano={paso === 'confirmar' ? 'normal' : 'medio'} titulo="Cerrar caja" onCerrar={onCerrar} onEnviar={enviar}
      subtitulo={paso === 'confirmar' ? 'Revisá el conteo antes de finalizar el turno.' : 'Arqueo a ciegas: ingresá la cantidad de billetes y monedas en caja (Tab avanza al siguiente campo).'}>
      {paso === 'confirmar' ? <PasoConfirmar nombreCaja={nombreCaja} conteo={conteo} total={total} /> : <ContadorBilletes conteo={conteo} onPoner={poner} onSumar={sumar} />}
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <PieCierre paso={paso === 'confirmar' ? 'confirmar' : 'contar'} total={total} cerrando={cerrando} onVolver={() => setPaso('contar')} />
    </Hoja>
  );
}
