/**
 * HojaFijo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Crear, cambiar o quitar un gasto fijo: qué es, cuánto suele ser,
 *            cada cuánto y cuándo toca.
 *
 * POR QUÉ EXISTE: Se registra una vez y EVI avisa en cada fecha. No se paga
 *            solo: el monto real se confirma al pagar.
 *
 * DEPENDE DE: ./CamposGasto.tsx, components/ui/CampoSelect.tsx, lib/gastos.ts
 * USADO EN:   ./PantallaGastos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { CADA_MESES, faltaEnFijo } from '@/lib/gastos';
import { montoTexto } from '@/lib/porPagar';
import type { FormaFijo, GastoFijo, MesDeGastos } from '@/types/gastos';
import { AvisoCampo, CampoCategoria, CampoMontoGasto } from './CamposGasto';

interface HojaFijoProps {
  mes: MesDeGastos;
  fijo?: GastoFijo;
  enviando: boolean;
  error: string | null;
  onGuardar: (f: FormaFijo) => Promise<boolean>;
  onQuitar: () => Promise<boolean>;
  onCerrar: () => void;
}

const formaInicial = (mes: MesDeGastos, fijo?: GastoFijo): FormaFijo => ({
  tipo: mes.categorias.find((c) => c.id === fijo?.categoriaId)?.tipo ?? 'fijo', categoriaId: fijo?.categoriaId ?? '', categoriaNueva: null,
  nombre: fijo?.nombre ?? '', monto: fijo ? montoTexto(fijo.monto) : '', vence: fijo?.vence ?? '', cada: fijo?.cada ?? 1,
});

function Quitar({ enviando, onQuitar }: { enviando: boolean; onQuitar: () => void }) {
  const [confirma, setConfirma] = useState(false);
  if (!confirma) return <Button variant="ghost" onClick={() => setConfirma(true)}>Quitar gasto fijo</Button>;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-light px-3.5 py-2 text-sm text-dark">
      <span>Ya no recibirá avisos. Los pagos hechos se conservan.</span>
      <span className="flex gap-2">
        <Button variant="ghost" onClick={() => setConfirma(false)}>Cancelar</Button>
        <Button variant="soft" disabled={enviando} onClick={onQuitar}>Quitar</Button>
      </span>
    </div>
  );
}

export function HojaFijo({ mes, fijo, enviando, error, onGuardar, onQuitar, onCerrar }: HojaFijoProps) {
  const [f, setF] = useState(() => formaInicial(mes, fijo));
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar = (c: Partial<FormaFijo>) => { setF((v) => ({ ...v, ...c })); setFalta(null); };
  const guardar = async () => {
    const que = faltaEnFijo(f);
    setFalta(que);
    if (!que && !enviando && await onGuardar(f)) onCerrar();
  };
  const quitar = async () => { if (await onQuitar()) onCerrar(); };
  return (
    <Hoja lateral titulo={fijo ? 'Editar gasto fijo' : 'Agregar gasto fijo'} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <CampoCategoria categorias={mes.categorias} valor={f} puedeCrear onCambiar={cambiar} />
      <Input label="Nombre (opcional)" value={f.nombre} maxLength={80} autoComplete="off" placeholder="Luz del local" onChange={(e) => cambiar({ nombre: e.target.value })} />
      <CampoMontoGasto etiqueta="Monto aproximado" valor={f.monto} onCambiar={(monto) => cambiar({ monto })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Próximo pago" type="date" value={f.vence} onChange={(e) => cambiar({ vence: e.target.value })} />
        <CampoSelect label="Frecuencia" value={String(f.cada)} opciones={CADA_MESES} onChange={(v) => cambiar({ cada: Number(v) })} />
      </div>
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar gasto fijo'}</Button>
        {fijo && <Quitar enviando={enviando} onQuitar={() => void quitar()} />}
      </div>
    </Hoja>
  );
}
