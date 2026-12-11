/**
 * PantallaMiembros.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El equipo de la empresa: quién entra, con qué rol, y
 *            agregar o quitar acceso.
 *
 * POR QUÉ EXISTE: Antes, sumar un cajero era correr SQL. Solo pinta: los
 *            datos y acciones vienen de hooks/useMiembros.ts.
 *
 * DEPENDE DE: CabeceraPantalla, EsqueletoLista, TarjetaMiembro,
 *             HojaAgregarMiembro, HojaCambiarPin, HojaPermisosExtra,
 *             lib/miembros.ts
 * USADO EN:   app/(erp)/miembros/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { UserCog, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { estaActivo } from '@/lib/miembros';
import { RUTA_INICIO } from '@/lib/routes';
import type { EquipoEmpresa, Miembro } from '@/types/miembros';
import { CabeceraPantalla } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import type { DatosPersonal } from './CamposPersonal';
import { HojaAgregarMiembro } from './HojaAgregarMiembro';
import { HojaCambiarPin } from './HojaCambiarPin';
import { HojaPermisosExtra } from './HojaPermisosExtra';
import { TarjetaMiembro } from './TarjetaMiembro';

interface PantallaMiembrosProps {
  equipo: EquipoEmpresa;
  isLoading: boolean;
  error: string | null;
  enviando: boolean;
  onReintentar: () => void;
  onAgregar: (correo: string, rol: string) => Promise<string | null>;
  onCambiar: (userId: string, rol: string, activo: boolean) => Promise<string | null>;
  personal: AccionesPersonal;
}

// Personal con PIN y permisos extra (hooks/usePersonalPin.ts).
export interface AccionesPersonal {
  enviando: boolean;
  agregar: (datos: DatosPersonal & { rol: string }) => Promise<string | null>;
  cambiarPin: (userId: string, pin: string) => Promise<string | null>;
  cambiarPermiso: (userId: string, permiso: string, activo: boolean) => Promise<string | null>;
}

type HojaAbierta = { tipo: 'pin' | 'permisos'; userId: string } | null;

function HojaDeMiembro({ hoja, equipo, personal, onCerrar }: { hoja: HojaAbierta; equipo: EquipoEmpresa; personal: AccionesPersonal; onCerrar: () => void }) {
  // Se busca en la lista viva: al marcar un permiso, la hoja ve el cambio.
  const m: Miembro | undefined = hoja ? equipo.miembros.find((x) => x.userId === hoja.userId) : undefined;
  if (!hoja || !m) return null;
  if (hoja.tipo === 'pin') {
    return <HojaCambiarPin nombre={m.nombre || 'esta persona'} enviando={personal.enviando}
      onGuardar={(pin) => personal.cambiarPin(m.userId, pin)} onCerrar={onCerrar} />;
  }
  return <HojaPermisosExtra miembro={m} roles={equipo.roles} permisos={equipo.permisos}
    onCambiar={(p, a) => personal.cambiarPermiso(m.userId, p, a)} onCerrar={onCerrar} />;
}

interface ListaProps {
  equipo: EquipoEmpresa;
  onCambiar: (userId: string, rol: string, activo: boolean) => void;
  onAbrir: (hoja: NonNullable<HojaAbierta>) => void;
}

function Lista({ equipo, onCambiar, onAbrir }: ListaProps) {
  const nombres = new Map(equipo.roles.map((r) => [r.codigo, r.nombre]));
  // El rol «dueno» no viene en roles si quien mira no es el dueño general.
  const nombreRol = (codigo: string) => nombres.get(codigo) ?? (codigo === 'dueno' ? 'Dueño' : codigo);
  return (
    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {equipo.miembros.map((m) => (
        <TarjetaMiembro key={m.userId} miembro={m} nombreRol={nombreRol} onCambiar={(rol, activo) => onCambiar(m.userId, rol, activo)}
          onPermisos={() => onAbrir({ tipo: 'permisos', userId: m.userId })} onCambiarPin={() => onAbrir({ tipo: 'pin', userId: m.userId })} />
      ))}
    </ul>
  );
}

export function PantallaMiembros(props: PantallaMiembrosProps) {
  const { equipo, isLoading, error } = props;
  const [agregando, setAgregando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [hoja, setHoja] = useState<HojaAbierta>(null);
  const activos = equipo.miembros.filter((m) => estaActivo(m.roles)).length;
  const cambiar = async (userId: string, rol: string, activo: boolean) => setAviso(await props.onCambiar(userId, rol, activo));
  return (
    <div className="flex flex-col gap-3 md:gap-4 lg:gap-5">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Panel' }} Icon={UserCog} titulo="Miembros"
        frase="Quién entra a la empresa y qué puede hacer." detalle={isLoading || error ? undefined : `${activos} con acceso`} numeros={[]}
        accion={<Button variant="primary" icon={<UserPlus size={16} aria-hidden />} onClick={() => setAgregando(true)} disabled={isLoading}>Agregar</Button>} />
      {aviso && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">{aviso}</p>}
      {isLoading && equipo.miembros.length === 0 ? <EsqueletoLista /> : error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
          <p className="font-semibold">{error}</p><Button variant="soft" onClick={props.onReintentar}>Reintentar</Button>
        </div>
      ) : equipo.miembros.length === 0 ? (
        <p className="rounded-card bg-surface px-6 py-10 text-center text-muted ring-1 ring-line">Todavía no hay nadie más en el equipo. Agregá a tu primer cajero.</p>
      ) : <Lista equipo={equipo} onCambiar={(u, r, a) => void cambiar(u, r, a)} onAbrir={setHoja} />}
      {agregando && <HojaAgregarMiembro roles={equipo.roles} enviando={props.enviando || props.personal.enviando}
        onAgregar={props.onAgregar} onAgregarPersonal={props.personal.agregar} onCerrar={() => setAgregando(false)} />}
      <HojaDeMiembro hoja={hoja} equipo={equipo} personal={props.personal} onCerrar={() => setHoja(null)} />
    </div>
  );
}
