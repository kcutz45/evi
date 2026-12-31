/**
 * HojaJornadas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las horas de un empleado en un día: dónde marcó, corregirlas,
 *            quitarlas o agregar las que faltan.
 *
 * POR QUÉ EXISTE: Alguien olvida marcar o no tiene teléfono. Toda corrección
 *            pide motivo y deja a la vista quién la hizo y la hora original.
 *
 * DEPENDE DE: lib/jornadas.ts, gastos/CamposGasto.tsx
 * USADO EN:   ./VentanasSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { MOTIVO_MAXIMO } from '@/lib/constants';
import { faltaEnJornada, horaCampo, textoHoras, textoLugar, tramo } from '@/lib/jornadas';
import type { Empleado, FormaJornada, Jornada } from '@/types/sueldos';
import { AvisoCampo } from '../gastos/CamposGasto';

interface HojaJornadasProps {
  e: Empleado;
  fecha: string;
  // Nadie corrige lo suyo, salvo quien paga.
  puedeCorregir: boolean;
  enviando: boolean;
  error: string | null;
  onGuardar: (jornadaId: string | null, f: FormaJornada, quitar: boolean) => Promise<boolean>;
  onCambio: () => void;
  onCerrar: () => void;
}

function Lugares({ j }: { j: Jornada }) {
  const linea = (titulo: string, texto: string, duda: boolean) => <p className={duda ? 'font-medium text-gold-ink' : undefined}>{titulo}: {texto}</p>;
  const duda = (l: Jornada['lugarSalida']) => l === 'fuera' || l === 'sin_ubicacion';
  // Al quitar una jornada la hora no cambia: no se repite.
  const original = j.original ? tramo(j.original.entrada, j.original.salida) : null;
  const antes = original === tramo(j.entrada, j.salida) ? null : original;
  return (
    <div className="text-xs text-muted">
      {linea('Entrada', textoLugar(j.lugarEntrada, j.distanciaEntrada), duda(j.lugarEntrada))}
      {j.lugarSalida && linea('Salida', textoLugar(j.lugarSalida, j.distanciaSalida), duda(j.lugarSalida))}
      {j.revisiones > 0 && linea('Durante la jornada', j.revisionesFuera > 0 ? `fuera en ${j.revisionesFuera} de ${j.revisiones} comprobaciones` : `en el negocio (${j.revisiones})`, j.revisionesFuera > 0)}
      {j.corrigio && <p>{antes ? `Antes: ${antes} · ` : ''}{j.corrigio}: {j.motivo}</p>}
    </div>
  );
}

function Fila({ j, onCorregir }: { j: Jornada; onCorregir: (() => void) | null }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-semibold text-dark', j.quitada && 'text-muted line-through')}>{tramo(j.entrada, j.salida)}</p>
        <p className="text-xs text-muted">{j.quitada ? 'Quitada' : j.sinSalida ? 'No marcó su salida' : j.minutos === null ? 'Trabajando' : textoHoras(j.minutos)}</p>
        <Lugares j={j} />
      </div>
      {onCorregir && !j.quitada && <Button variant="soft" onClick={onCorregir}>Corregir</Button>}
    </li>
  );
}

interface FormularioProps { j: Jornada | null; enviando: boolean; error: string | null; onGuardar: (f: FormaJornada, quitar: boolean) => void; onCambio: () => void; onCancelar: () => void }

function Formulario({ j, enviando, error, onGuardar, onCambio, onCancelar }: FormularioProps) {
  const [f, setF] = useState<FormaJornada>({ entrada: horaCampo(j?.entrada ?? null), salida: horaCampo(j?.salida ?? null), motivo: '' });
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar = (c: Partial<FormaJornada>) => { setF((v) => ({ ...v, ...c })); setFalta(null); onCambio(); };
  const enviar = (quitar: boolean) => {
    const que = faltaEnJornada(f, quitar);
    setFalta(que);
    if (!que && !enviando) onGuardar(f, quitar);
  };
  return (
    <section aria-label={j ? 'Corregir horas' : 'Agregar horas'} className="flex flex-col gap-3 rounded-tile p-3.5 ring-1 ring-line">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Entrada" type="time" value={f.entrada} onChange={(ev) => cambiar({ entrada: ev.target.value })} />
        <Input label="Salida" type="time" value={f.salida} onChange={(ev) => cambiar({ salida: ev.target.value })} />
      </div>
      <Input label="Motivo" value={f.motivo} maxLength={MOTIVO_MAXIMO} autoComplete="off" placeholder="Olvidó marcar" onChange={(ev) => cambiar({ motivo: ev.target.value })} />
      <AvisoCampo texto={falta ?? error} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={enviando} onClick={() => enviar(false)}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
        <Button variant="ghost" onClick={onCancelar}>Cancelar</Button>
        {j && <Button variant="ghost" className="ml-auto" disabled={enviando} onClick={() => enviar(true)}>Quitar</Button>}
      </div>
    </section>
  );
}

export function HojaJornadas({ e, fecha, puedeCorregir, enviando, error, onGuardar, onCambio, onCerrar }: HojaJornadasProps) {
  // 'nueva' agrega; un id corrige esa; null solo muestra.
  const [editando, setEditando] = useState<string | null>(null);
  const abrir = (cual: string | null) => { setEditando(cual); onCambio(); };
  const elegida = e.jornadas.find((j) => j.id === editando) ?? null;
  const guardar = async (f: FormaJornada, quitar: boolean) => { if (await onGuardar(elegida?.id ?? null, f, quitar)) setEditando(null); };
  return (
    <Hoja lateral titulo={`Horas de ${e.nombre}`} subtitulo={fecha} onCerrar={onCerrar}>
      {e.jornadas.length === 0 && !editando && <p className="text-sm text-muted">No marcó entrada este día.</p>}
      {e.jornadas.length > 0 && <ul className="divide-y divide-line">{e.jornadas.map((j) => <Fila key={j.id} j={j} onCorregir={puedeCorregir && !editando ? () => abrir(j.id) : null} />)}</ul>}
      {editando && <Formulario key={editando} j={elegida} enviando={enviando} error={error} onGuardar={(f, quitar) => void guardar(f, quitar)} onCambio={onCambio} onCancelar={() => abrir(null)} />}
      {puedeCorregir && !editando && <Button variant="soft" className="self-start" icon={<Plus size={16} aria-hidden />} onClick={() => abrir('nueva')}>Agregar horas</Button>}
      {!puedeCorregir && <p className="text-xs text-muted">Sus horas las corrige otra persona.</p>}
    </Hoja>
  );
}
