/**
 * HojaDatosEmpleado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar, cambiar o quitar un empleado: nombre, puesto, trato
 *            (hora, día, quincena o mes), cuánto gana y su usuario.
 *
 * POR QUÉ EXISTE: El trato cambia por persona. El usuario es opcional: con él,
 *            el empleado marca su entrada y su salida.
 *
 * DEPENDE DE: gastos/CamposGasto.tsx, ../Segmentado.tsx, lib/sueldos.ts
 * USADO EN:   ./VentanasSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { formatCurrency } from '@/lib/formatCurrency';
import { montoTexto } from '@/lib/porPagar';
import { faltaEnEmpleado, FORMAS_PAGO, textoForma } from '@/lib/sueldos';
import type { Empleado, FormaEmpleado } from '@/types/sueldos';
import { AvisoCampo, CampoMontoGasto } from '../gastos/CamposGasto';
import { Segmentado } from '../Segmentado';

const HORAS_DIA = 8;
// En el teléfono las cuatro van en una fila: «Hora», no «Por hora».
const CORTAS = FORMAS_PAGO.map((x) => ({ valor: x.valor, texto: x.texto.replace('Por ', '').replace(/^./, (l) => l.toUpperCase()) }));

interface HojaDatosEmpleadoProps {
  e?: Empleado;
  usuarios: { id: string; nombre: string }[];
  enviando: boolean;
  error: string | null;
  onGuardar: (f: FormaEmpleado) => Promise<boolean>;
  onQuitar: () => Promise<boolean>;
  onCambio: () => void;
  onCerrar: () => void;
}

function Quitar({ adelanto, enviando, onQuitar }: { adelanto: number; enviando: boolean; onQuitar: () => void }) {
  const [confirma, setConfirma] = useState(false);
  if (!confirma) return <Button variant="ghost" onClick={() => setConfirma(true)}>Quitar empleado</Button>;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-light px-3.5 py-2 text-sm text-dark">
      <span>{adelanto > 0 ? `Tiene ${formatCurrency(adelanto)} de adelanto sin descontar. ` : ''}Ya no aparecerá en la lista. Sus pagos se conservan en Gastos.</span>
      <span className="flex gap-2">
        <Button variant="ghost" onClick={() => setConfirma(false)}>Cancelar</Button>
        <Button variant="soft" disabled={enviando} onClick={onQuitar}>Quitar</Button>
      </span>
    </div>
  );
}

export function HojaDatosEmpleado({ e, usuarios, enviando, error, onGuardar, onQuitar, onCambio, onCerrar }: HojaDatosEmpleadoProps) {
  const [f, setF] = useState<FormaEmpleado>({ nombre: e?.nombre ?? '', puesto: e?.puesto ?? '', forma: e?.forma ?? 'dia', monto: e?.sueldo ? montoTexto(e.sueldo.monto) : '',
    usuarioId: e?.sueldo?.usuarioId ?? '', horasDia: String(e?.horasDia ?? HORAS_DIA) });
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar = (c: Partial<FormaEmpleado>) => { setF((v) => ({ ...v, ...c })); setFalta(null); onCambio(); };
  const guardar = async () => {
    const que = faltaEnEmpleado(f);
    setFalta(que);
    if (!que && !enviando && await onGuardar(f)) onCerrar();
  };
  const quitar = async () => { if (await onQuitar()) onCerrar(); };
  return (
    <Hoja lateral titulo={e ? 'Editar empleado' : 'Agregar empleado'} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Input label="Nombre" value={f.nombre} maxLength={80} autoComplete="off" autoFocus={!e} onChange={(ev) => cambiar({ nombre: ev.target.value })} />
      <Input label="Puesto (opcional)" value={f.puesto} maxLength={40} autoComplete="off" placeholder="Bodega" onChange={(ev) => cambiar({ puesto: ev.target.value })} />
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-dark">Forma de pago</h3>
        <Segmentado etiqueta="Forma de pago" valor={f.forma} opciones={CORTAS} onCambiar={(forma) => cambiar({ forma })} />
      </section>
      <CampoMontoGasto etiqueta={`Gana ${textoForma(f.forma)}`} valor={f.monto} onCambiar={(monto) => cambiar({ monto })} />
      {f.forma === 'dia' && (
        <Input label="Horas del día completo" inputMode="decimal" autoComplete="off" value={f.horasDia} hint="Al completarlas, el día se marca solo."
          onChange={(ev) => cambiar({ horasDia: ev.target.value })} />
      )}
      <CampoSelect label="Usuario de EVI (opcional)" value={f.usuarioId} hint="Con su usuario marca entrada y salida." onChange={(usuarioId) => cambiar({ usuarioId })}
        opciones={[{ valor: '', texto: 'Sin usuario' }, ...usuarios.map((u) => ({ valor: u.id, texto: u.nombre }))]} />
      {e?.forma === 'dia' && <p className="text-xs text-muted">Los días ya marcados conservan su monto.</p>}
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
        {e && <Quitar adelanto={e.sueldo?.adelanto ?? 0} enviando={enviando} onQuitar={() => void quitar()} />}
      </div>
    </Hoja>
  );
}
