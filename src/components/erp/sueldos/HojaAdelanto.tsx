/**
 * HojaAdelanto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Entregar un adelanto de sueldo.
 *
 * POR QUÉ EXISTE: Es dinero que sale hoy y queda por descontar: al pagar se
 *            decide cuánto se resta.
 *
 * DEPENDE DE: gastos/CamposGasto.tsx, fondos/SolicitarFondos.tsx, lib/sueldos.ts
 * USADO EN:   ./VentanasSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { SolicitarFondos } from '@/components/erp/fondos/SolicitarFondos';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { faltaEnAdelanto } from '@/lib/sueldos';
import type { CuentaGasto } from '@/types/gastos';
import type { Empleado, FormaAdelanto } from '@/types/sueldos';
import { AvisoCampo, CampoCuenta, CampoMontoGasto } from '../gastos/CamposGasto';

interface HojaAdelantoProps {
  e: Empleado;
  cuentas: CuentaGasto[];
  cuentaInicial: string;
  enviando: boolean;
  error: string | null;
  sinFondos: boolean;
  onGuardar: (f: FormaAdelanto) => Promise<boolean>;
  onCambio: () => void;
  onCerrar: () => void;
}

export function HojaAdelanto({ e, cuentas, cuentaInicial, enviando, error, sinFondos, onGuardar, onCambio, onCerrar }: HojaAdelantoProps) {
  const [f, setF] = useState<FormaAdelanto>({ cuentaId: cuentaInicial || (cuentas.length === 1 ? cuentas[0]?.id ?? '' : ''), monto: '', nota: '' });
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar = (c: Partial<FormaAdelanto>) => { setF((v) => ({ ...v, ...c })); setFalta(null); onCambio(); };
  const pendiente = e.sueldo?.adelanto ?? 0;
  const guardar = async () => {
    const que = faltaEnAdelanto(f);
    setFalta(que);
    if (!que && !enviando && await onGuardar(f)) onCerrar();
  };
  return (
    <Hoja lateral titulo={`Adelanto a ${e.nombre}`} subtitulo={pendiente > 0 ? `Ya tiene ${formatCurrency(pendiente)} por descontar` : undefined} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <CampoMontoGasto etiqueta="Monto" valor={f.monto} onCambiar={(monto) => cambiar({ monto })} />
      <CampoCuenta cuentas={cuentas} valor={f.cuentaId} onCambiar={(cuentaId) => cambiar({ cuentaId })} />
      <Input label="Nota (opcional)" value={f.nota} maxLength={120} autoComplete="off" onChange={(ev) => cambiar({ nota: ev.target.value })} />
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        {sinFondos && <SolicitarFondos cuentaId={f.cuentaId} monto={leerMonto(f.monto) ?? 0} motivo="Adelanto de sueldo" />}
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Entregar adelanto'}</Button>
      </div>
    </Hoja>
  );
}
