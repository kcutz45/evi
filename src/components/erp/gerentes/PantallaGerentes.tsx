/**
 * PantallaGerentes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El control del dueño: cada empresa con sus gerentes, y
 *            crear, suspender o cambiarle el PIN a cada uno.
 *
 * POR QUÉ EXISTE: En Miembros se ve una empresa a la vez; el dueño
 *            necesita ver a todos sus gerentes juntos. Solo pinta.
 *
 * DEPENDE DE: CabeceraPantalla, EsqueletoLista, VacioErp, FilaGerente,
 *             HojaNuevoGerente, miembros/HojaCambiarPin
 * USADO EN:   app/(erp)/gerentes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { nombreRubro, type EmpresaConGerentes, type Gerente } from '@/lib/gerentes';
import { RUTA_CONFIGURACION } from '@/lib/routes';
import { CabeceraPantalla } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import type { DatosPersonal } from '../miembros/CamposPersonal';
import { HojaCambiarPin } from '../miembros/HojaCambiarPin';
import { VacioErp } from '../VacioErp';
import { FilaGerente } from './FilaGerente';
import { HojaNuevoGerente } from './HojaNuevoGerente';

interface PantallaGerentesProps {
  empresas: EmpresaConGerentes[];
  isLoading: boolean;
  error: string | null;
  enviando: boolean;
  onReintentar: () => void;
  onCrear: (companyId: string, datos: DatosPersonal) => Promise<string | null>;
  onAcceso: (companyId: string, userId: string, activo: boolean) => Promise<string | null>;
  onPin: (companyId: string, userId: string, pin: string) => Promise<string | null>;
}

type Abierta = { empresa: EmpresaConGerentes; gerente?: Gerente } | null;

function TarjetaEmpresa({ empresa, enviando, onNuevo, onPin, onAcceso }: {
  empresa: EmpresaConGerentes; enviando: boolean; onNuevo: () => void; onPin: (g: Gerente) => void; onAcceso: (g: Gerente, activo: boolean) => void;
}) {
  const equipo = empresa.equipo === 1 ? '1 persona en el equipo' : `${empresa.equipo} personas en el equipo`;
  return (
    <section className="rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold leading-tight">{empresa.nombre}</h2>
          <p className="text-sm text-muted">{nombreRubro(empresa.rubro)} · {equipo}</p>
        </div>
        <Button variant="soft" icon={<Plus size={16} aria-hidden />} onClick={onNuevo}>Gerente</Button>
      </div>
      {empresa.gerentes.length === 0 ? <p className="mt-3 border-t border-line pt-3 text-sm text-muted">Sin gerente asignado.</p> : (
        <ul className="mt-2 divide-y divide-line border-t border-line">
          {empresa.gerentes.map((g) => <FilaGerente key={g.userId} gerente={g} enviando={enviando} onPin={() => onPin(g)} onAcceso={(a) => onAcceso(g, a)} />)}
        </ul>
      )}
    </section>
  );
}

export function PantallaGerentes(props: PantallaGerentesProps) {
  const { empresas, isLoading, error, enviando } = props;
  const [abierta, setAbierta] = useState<Abierta>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const activos = empresas.reduce((n, e) => n + e.gerentes.filter((g) => g.activo).length, 0);
  const acceso = async (e: EmpresaConGerentes, g: Gerente, activo: boolean) => setAviso(await props.onAcceso(e.id, g.userId, activo));
  const cerrar = () => setAbierta(null);
  const g = abierta?.gerente;
  return (
    <div className="flex flex-col gap-3.5">
      <CabeceraPantalla volver={{ href: RUTA_CONFIGURACION, texto: 'Configuración' }} Icon={ShieldCheck} titulo="Gerentes"
        frase="Quién maneja cada empresa. Visible solo para usted." detalle={isLoading || error ? undefined : `${activos} con acceso`} numeros={[]} />
      {aviso && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">{aviso}</p>}
      {isLoading && empresas.length === 0 ? <EsqueletoLista /> : error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
          <p className="font-semibold">{error}</p><Button variant="soft" onClick={props.onReintentar}>Reintentar</Button>
        </div>
      ) : empresas.length === 0 ? <VacioErp Icon={ShieldCheck} mensaje="No hay empresas registradas. Cree la primera desde el Dashboard." /> : (
        <div className="grid items-start gap-3 xl:grid-cols-2">
          {empresas.map((e) => (
            <TarjetaEmpresa key={e.id} empresa={e} enviando={enviando} onNuevo={() => setAbierta({ empresa: e })}
              onPin={(gerente) => setAbierta({ empresa: e, gerente })} onAcceso={(x, a) => void acceso(e, x, a)} />
          ))}
        </div>
      )}
      {abierta && !g && <HojaNuevoGerente empresa={abierta.empresa.nombre} enviando={enviando} onCrear={(d) => props.onCrear(abierta.empresa.id, d)} onCerrar={cerrar} />}
      {abierta && g && <HojaCambiarPin nombre={g.nombre || 'este gerente'} enviando={enviando} onGuardar={(pin) => props.onPin(abierta.empresa.id, g.userId, pin)} onCerrar={cerrar} />}
    </div>
  );
}
