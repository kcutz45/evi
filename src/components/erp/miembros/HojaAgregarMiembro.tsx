/**
 * HojaAgregarMiembro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar a alguien al equipo, de dos formas:
 *            - Teléfono y PIN (personal de tienda): el Dueño escribe
 *              nombre, teléfono y un PIN de 6 números, y elige el rol.
 *            - Correo: la persona ya creó su cuenta en EVI.
 *
 * POR QUÉ EXISTE: Al cajero solo se le da teléfono y PIN (decidido con
 *            el dueño, 37_personal_pin.sql). Al terminar se muestra el
 *            PIN una vez para que el Dueño se lo pase.
 *
 * DEPENDE DE: components/ui (Hoja, Input, Button), SelectorRol,
 *             CamposPersonal, lib/personal.ts
 * USADO EN:   components/erp/miembros/PantallaMiembros.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Mail } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { generarPin, normalizarTelefono, telefonoLegible } from '@/lib/personal';
import { RUTA_REGISTRO } from '@/lib/routes';
import type { RolDisponible } from '@/types/miembros';
import { CamposPersonal, type DatosPersonal } from './CamposPersonal';
import { SelectorRol } from './SelectorRol';

type Forma = 'pin' | 'correo';

interface HojaAgregarMiembroProps {
  roles: RolDisponible[];
  enviando: boolean;
  onAgregar: (correo: string, rol: string) => Promise<string | null>;
  onAgregarPersonal: (datos: DatosPersonal & { rol: string }) => Promise<string | null>;
  onCerrar: () => void;
}

const PESTANA = 'min-h-11 flex-1 rounded-tile px-3 text-sm font-semibold';

function Pestanas({ forma, onCambiar }: { forma: Forma; onCambiar: (f: Forma) => void }) {
  const boton = (f: Forma, texto: string) => (
    <button type="button" aria-pressed={forma === f} onClick={() => onCambiar(f)}
      className={cn(PESTANA, forma === f ? 'bg-surface text-dark shadow-sm ring-1 ring-line' : 'text-muted hover:text-dark')}>
      {texto}
    </button>
  );
  return <div className="flex gap-1 rounded-card bg-light p-1">{boton('pin', 'Teléfono y PIN')}{boton('correo', 'Con correo')}</div>;
}

// El PIN solo se ve aquí: después nadie lo puede volver a leer.
function Listo({ datos, onCerrar }: { datos: DatosPersonal; onCerrar: () => void }) {
  const tel = normalizarTelefono(datos.telefono);
  return (
    <Hoja titulo="Listo" subtitulo="Pasale estos datos. El PIN no se vuelve a mostrar; si se le olvida, le das uno nuevo." onCerrar={onCerrar}>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-card bg-mint-soft p-4 text-mint-ink dark:text-mint-dark">
        <dt className="text-sm">Nombre</dt><dd className="min-w-0 break-words font-semibold">{datos.nombre.trim()}</dd>
        <dt className="text-sm">Teléfono</dt><dd className="min-w-0 break-words font-semibold">{tel ? telefonoLegible(tel) : datos.telefono}</dd>
        <dt className="text-sm">PIN</dt><dd className="font-mono text-xl font-bold tracking-widest">{datos.pin}</dd>
      </dl>
      <p className="text-sm text-muted">Entra en EVI con «Soy personal de tienda: entrar con teléfono y PIN».</p>
      <div className="flex justify-end"><Button type="button" variant="primary" onClick={onCerrar}>Entendido</Button></div>
    </Hoja>
  );
}

export function HojaAgregarMiembro({ roles, enviando, onAgregar, onAgregarPersonal, onCerrar }: HojaAgregarMiembroProps) {
  const [forma, setForma] = useState<Forma>('pin');
  const [correo, setCorreo] = useState('');
  const [personal, setPersonal] = useState<DatosPersonal>(() => ({ nombre: '', telefono: '', pin: generarPin() }));
  const [rol, setRol] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState(false);
  // El personal con PIN no recibe el rol de Dueño (también lo frena la base).
  const rolesDeForma = forma === 'pin' ? roles.filter((r) => r.codigo !== 'dueno') : roles;
  const enviar = async () => {
    if (enviando) return;
    const e = forma === 'pin' ? await onAgregarPersonal({ ...personal, rol }) : await onAgregar(correo, rol);
    if (e) setError(e); else if (forma === 'pin') setCreado(true); else onCerrar();
  };
  const cambiarForma = (f: Forma) => {
    setForma(f);
    setError(null);
    setRol((r) => (r === 'dueno' ? '' : r));
  };
  if (creado) return <Listo datos={personal} onCerrar={onCerrar} />;
  return (
    <Hoja titulo="Agregar al equipo" onCerrar={onCerrar} onEnviar={() => void enviar()}
      subtitulo={forma === 'pin' ? 'Para cajeros y demás personal: entra con su teléfono y un PIN, sin correo.'
        : `La persona ya creó su cuenta en EVI (${RUTA_REGISTRO}) con su correo y su contraseña.`}>
      <Pestanas forma={forma} onCambiar={cambiarForma} />
      {forma === 'pin' ? <CamposPersonal datos={personal} onCambiar={setPersonal} /> : (
        <Input label="Correo de su cuenta" type="email" inputMode="email" autoComplete="off" autoFocus value={correo}
          onChange={(e) => setCorreo(e.target.value)} placeholder="ana@gmail.com" icon={<Mail size={16} aria-hidden />} />
      )}
      <SelectorRol roles={rolesDeForma} valor={rol} onCambiar={setRol} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex justify-end gap-2 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={enviando}>{enviando ? 'Agregando…' : 'Agregar'}</Button>
      </div>
    </Hoja>
  );
}
