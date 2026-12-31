/**
 * HojaApoyo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pagar a alguien contratado solo por el día: quién, qué hizo,
 *            cuánto y de qué cuenta.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): ese pago se perdía. No se
 *            agrega como empleado; queda en Gastos como «Personal de apoyo».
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
import { leerMonto } from '@/lib/formatCurrency';
import { faltaEnApoyo } from '@/lib/sueldos';
import type { CuentaGasto } from '@/types/gastos';
import type { FormaApoyo } from '@/types/sueldos';
import { AvisoCampo, CampoCuenta, CampoMontoGasto } from '../gastos/CamposGasto';

interface HojaApoyoProps {
  cuentas: CuentaGasto[];
  cuentaInicial: string;
  enviando: boolean;
  error: string | null;
  sinFondos: boolean;
  onPagar: (f: FormaApoyo) => Promise<boolean>;
  onCambio: () => void;
  onCerrar: () => void;
}

export function HojaApoyo({ cuentas, cuentaInicial, enviando, error, sinFondos, onPagar, onCambio, onCerrar }: HojaApoyoProps) {
  const [f, setF] = useState<FormaApoyo>({ cuentaId: cuentaInicial || (cuentas.length === 1 ? cuentas[0]?.id ?? '' : ''), nombre: '', trabajo: '', monto: '' });
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar = (c: Partial<FormaApoyo>) => { setF((v) => ({ ...v, ...c })); setFalta(null); onCambio(); };
  const pagar = async () => {
    const que = faltaEnApoyo(f);
    setFalta(que);
    if (!que && !enviando && await onPagar(f)) onCerrar();
  };
  return (
    <Hoja lateral titulo="Personal de apoyo" subtitulo="Contratado solo por hoy" onCerrar={onCerrar} onEnviar={() => void pagar()}>
      <Input label="Nombre" value={f.nombre} maxLength={50} autoComplete="off" onChange={(ev) => cambiar({ nombre: ev.target.value })} />
      <Input label="Trabajo realizado" value={f.trabajo} maxLength={60} autoComplete="off" placeholder="Descargar camión" onChange={(ev) => cambiar({ trabajo: ev.target.value })} />
      <CampoMontoGasto etiqueta="Pago" valor={f.monto} onCambiar={(monto) => cambiar({ monto })} />
      <CampoCuenta cuentas={cuentas} valor={f.cuentaId} onCambiar={(cuentaId) => cambiar({ cuentaId })} />
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        {sinFondos && <SolicitarFondos cuentaId={f.cuentaId} monto={leerMonto(f.monto) ?? 0} motivo="Personal de apoyo" />}
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar pago'}</Button>
      </div>
    </Hoja>
  );
}
