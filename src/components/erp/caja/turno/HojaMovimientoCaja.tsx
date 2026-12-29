/**
 * HojaMovimientoCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente para sacar o meter efectivo en el cajón
 *            durante un turno abierto (retiro a bóveda, salida chica o
 *            ingreso de cambio), siempre con monto y motivo obligatorio.
 *
 * POR QUÉ EXISTE: Parte E (docs/ERP_VENTAS.md §1). Todo efectivo que
 *            entra o sale fuera de ventas queda registrado en el turno
 *            para que el cierre a ciegas cuadre al centavo.
 *
 * DEPENDE DE: Hoja, Button, CampoMonto, Input, lib/movimientoCaja.ts,
 *             fondos/SolicitarFondos.tsx
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowDownLeft, ArrowUpRight, Shield } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { SolicitarFondos } from '@/components/erp/fondos/SolicitarFondos';
import { cn } from '@/lib/cn';
import { escribirMonto, leerMonto } from '@/lib/formatCurrency';
import {
  OPCIONES_MOVIMIENTO_CAJA, validarMovimientoCaja, type MovimientoCajaValido,
} from '@/lib/movimientoCaja';
import type { TipoMovimientoCaja } from '@/types/ventas';

interface HojaMovimientoCajaProps {
  guardando: boolean;
  errorServidor: string | null;
  /** La cuenta de la caja, si el movimiento no se guardó por falta de saldo. */
  sinFondosEn: string | null;
  onGuardar: (mov: MovimientoCajaValido) => Promise<boolean>;
  onCerrar: () => void;
}

const ICONOS: Record<TipoMovimientoCaja, typeof Shield> = {
  retiro_boveda: Shield,
  salida: ArrowUpRight,
  entrada: ArrowDownLeft,
};

function SelectorTipo({ tipo, onElegir }: { tipo: TipoMovimientoCaja; onElegir: (t: TipoMovimientoCaja) => void }) {
  return (
    <div role="radiogroup" aria-label="Tipo de movimiento" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {OPCIONES_MOVIMIENTO_CAJA.map((op) => {
        const Icon = ICONOS[op.id];
        const activo = op.id === tipo;
        return (
          <button key={op.id} type="button" role="radio" aria-checked={activo} onClick={() => onElegir(op.id)}
            className={cn(
              'flex flex-col gap-1.5 rounded-tile p-3.5 text-left ring-1 transition-colors',
              activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-light text-dark ring-line hover:bg-track',
            )}>
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Icon size={15} aria-hidden /> {op.nombre}
            </span>
            <span className="text-xs leading-relaxed opacity-80">{op.ayuda}</span>
          </button>
        );
      })}
    </div>
  );
}

export function HojaMovimientoCaja({ guardando, errorServidor, sinFondosEn, onGuardar, onCerrar }: HojaMovimientoCajaProps) {
  const [tipo, setTipo] = useState<TipoMovimientoCaja>('retiro_boveda');
  const [montoTexto, setMontoTexto] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const opcion = OPCIONES_MOVIMIENTO_CAJA.find((x) => x.id === tipo) ?? OPCIONES_MOVIMIENTO_CAJA[0];

  const enviar = async () => {
    const valid = validarMovimientoCaja({ tipo, montoTexto, motivo });
    if (!valid.ok) return setErrorLocal(valid.error);
    setErrorLocal(null);
    if (await onGuardar(valid.datos)) onCerrar();
  };

  const alerta = errorLocal ?? errorServidor;
  return (
    <Hoja tamano="medio" titulo="Gestión de efectivo" subtitulo="Registre ingresos, egresos o retiros de efectivo del turno actual."
      onCerrar={onCerrar} onEnviar={() => void enviar()}>
      <SelectorTipo tipo={tipo} onElegir={(t) => { setTipo(t); setErrorLocal(null); }} />
      <CampoMonto etiqueta="Monto en efectivo" valor={montoTexto} autoFocus
        onCambiar={(t) => { setErrorLocal(null); setMontoTexto(escribirMonto(t, montoTexto)); }} />
      <Input label="Motivo (obligatorio)" placeholder={opcion?.placeholderMotivo ?? ''} value={motivo}
        onChange={(e) => { setErrorLocal(null); setMotivo(e.target.value); }} />
      {alerta && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">{alerta}</p>}
      {sinFondosEn && tipo === 'salida' && motivo.trim() && <SolicitarFondos cuentaId={sinFondosEn} monto={leerMonto(montoTexto) ?? 0} motivo={motivo.trim()} />}
      <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
        <Button variant="ghost" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar movimiento'}
        </Button>
      </div>
    </Hoja>
  );
}
