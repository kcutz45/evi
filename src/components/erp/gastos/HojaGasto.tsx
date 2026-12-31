/**
 * HojaGasto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar un gasto, o pagar uno fijo con su monto real.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026). A la vista solo lo
 *            indispensable; fecha y comprobante van plegados.
 *
 * DEPENDE DE: ./CamposGasto.tsx, fondos/SolicitarFondos.tsx, lib/gastos.ts
 * USADO EN:   ./PantallaGastos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { SolicitarFondos } from '@/components/erp/fondos/SolicitarFondos';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { hoyGT } from '@/lib/dates';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { faltaEnGasto, textoVence } from '@/lib/gastos';
import { montoTexto } from '@/lib/porPagar';
import type { FormaGasto, GastoFijo, MesDeGastos } from '@/types/gastos';
import { AvisoCampo, CampoCategoria, CampoCuenta, CampoMontoGasto } from './CamposGasto';

interface HojaGastoProps {
  mes: MesDeGastos;
  fijo?: GastoFijo;
  enviando: boolean;
  error: string | null;
  sinFondos: boolean;
  onGuardar: (f: FormaGasto) => Promise<boolean>;
  // Al cambiar algo, el aviso anterior ya no aplica.
  onCambio: () => void;
  onCerrar: () => void;
}

const formaInicial = (mes: MesDeGastos, fijo?: GastoFijo): FormaGasto => ({
  tipo: fijo ? 'fijo' : 'variable', categoriaId: fijo?.categoriaId ?? '', categoriaNueva: null, monto: fijo ? montoTexto(fijo.monto) : '',
  cuentaId: mes.cuentas.length === 1 ? mes.cuentas[0]?.id ?? '' : '', detalle: '', fecha: hoyGT(), comprobante: '',
});

function Opcionales({ f, conFecha, cambiar }: { f: FormaGasto; conFecha: boolean; cambiar: (c: Partial<FormaGasto>) => void }) {
  return (
    <details className="rounded-tile ring-1 ring-line">
      <summary className="flex min-h-11 cursor-pointer items-center px-3.5 text-sm font-medium text-dark">{conFecha ? 'Fecha y comprobante (opcional)' : 'Comprobante (opcional)'}</summary>
      <div className="grid gap-3 px-3.5 pb-3.5 sm:grid-cols-2">
        {conFecha && <Input label="Fecha del gasto" type="date" value={f.fecha} max={hoyGT()} onChange={(e) => cambiar({ fecha: e.target.value })} />}
        <Input label="Número de comprobante" value={f.comprobante} maxLength={40} autoComplete="off" onChange={(e) => cambiar({ comprobante: e.target.value })} />
      </div>
    </details>
  );
}

export function HojaGasto({ mes, fijo, enviando, error, sinFondos, onGuardar, onCambio, onCerrar }: HojaGastoProps) {
  const [f, setF] = useState(() => formaInicial(mes, fijo));
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar = (c: Partial<FormaGasto>) => { setF((v) => ({ ...v, ...c })); setFalta(null); onCambio(); };
  const monto = leerMonto(f.monto) ?? 0;
  const categoria = f.categoriaNueva ?? mes.categorias.find((c) => c.id === f.categoriaId)?.nombre ?? '';
  const guardar = async () => {
    const que = faltaEnGasto(f);
    setFalta(que);
    if (!que && !enviando && await onGuardar(f)) onCerrar();
  };
  return (
    <Hoja lateral titulo={fijo ? `Pagar ${fijo.nombre}` : 'Registrar gasto'} onCerrar={onCerrar} onEnviar={() => void guardar()}
      subtitulo={fijo ? `${fijo.categoria} · ${textoVence(fijo.vence, hoyGT())}` : undefined}>
      <CampoMontoGasto etiqueta={fijo ? 'Monto real' : 'Monto'} valor={f.monto} onCambiar={(v) => cambiar({ monto: v })} />
      {!fijo && <CampoCategoria categorias={mes.categorias} valor={f} puedeCrear={mes.administra} onCambiar={cambiar} />}
      <CampoCuenta cuentas={mes.cuentas} valor={f.cuentaId} onCambiar={(cuentaId) => cambiar({ cuentaId })} />
      <Input label="Detalle (opcional)" value={f.detalle} maxLength={120} autoComplete="off" onChange={(e) => cambiar({ detalle: e.target.value })} />
      <Opcionales f={f} conFecha={mes.administra} cambiar={cambiar} />
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        {sinFondos && <SolicitarFondos cuentaId={f.cuentaId} monto={monto} motivo={`Gasto: ${f.detalle.trim() || fijo?.nombre || categoria}`} />}
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : `${fijo ? 'Registrar pago' : 'Registrar gasto'}${monto ? ` de ${formatCurrency(monto)}` : ''}`}</Button>
      </div>
    </Hoja>
  );
}
