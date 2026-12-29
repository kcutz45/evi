/**
 * HojaNuevoGerente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Crear al gerente de una empresa: nombre, teléfono y PIN.
 *
 * POR QUÉ EXISTE: El dueño le da el acceso a cada gerente; de ahí en
 *            adelante el gerente agrega a su equipo desde Miembros.
 *
 * DEPENDE DE: components/ui (Hoja, Button), miembros/CamposPersonal,
 *             miembros/HojaDatosAcceso, lib/personal.ts
 * USADO EN:   components/erp/gerentes/PantallaGerentes.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { generarPin } from '@/lib/personal';
import { CamposPersonal, type DatosPersonal } from '../miembros/CamposPersonal';
import { HojaDatosAcceso } from '../miembros/HojaDatosAcceso';

interface HojaNuevoGerenteProps {
  empresa: string;
  enviando: boolean;
  onCrear: (datos: DatosPersonal) => Promise<string | null>;
  onCerrar: () => void;
}

export function HojaNuevoGerente({ empresa, enviando, onCrear, onCerrar }: HojaNuevoGerenteProps) {
  const [datos, setDatos] = useState<DatosPersonal>(() => ({ nombre: '', telefono: '', pin: generarPin() }));
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState(false);
  const guardar = async () => {
    if (enviando) return;
    const e = await onCrear(datos);
    if (e) setError(e); else setCreado(true);
  };
  if (creado) return <HojaDatosAcceso datos={datos} onCerrar={onCerrar} />;
  return (
    <Hoja titulo="Nuevo gerente" subtitulo={`Administrará ${empresa} y a su equipo. Sin acceso a otras empresas.`} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <CamposPersonal datos={datos} onCambiar={(d) => { setDatos(d); setError(null); }} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={enviando}>{enviando ? 'Creando…' : 'Crear gerente'}</Button>
      </div>
    </Hoja>
  );
}
