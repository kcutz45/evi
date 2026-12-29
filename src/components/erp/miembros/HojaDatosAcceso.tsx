/**
 * HojaDatosAcceso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Después de crear a alguien con teléfono y PIN, mostrar una
 *            sola vez los datos con que entra, para pasárselos.
 *
 * POR QUÉ EXISTE: El PIN no se puede volver a leer. La usan crear
 *            personal (Miembros) y crear gerentes (Gerentes).
 *
 * DEPENDE DE: components/ui (Hoja, Button), lib/personal.ts
 * USADO EN:   HojaAgregarMiembro.tsx, components/erp/gerentes/HojaNuevoGerente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { normalizarTelefono, telefonoLegible } from '@/lib/personal';
import type { DatosPersonal } from './CamposPersonal';

export function HojaDatosAcceso({ datos, onCerrar }: { datos: DatosPersonal; onCerrar: () => void }) {
  const tel = normalizarTelefono(datos.telefono);
  return (
    <Hoja titulo="Listo" subtitulo="Entregue estos datos. El PIN no se vuelve a mostrar; si lo olvida, genere uno nuevo." onCerrar={onCerrar}>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-card bg-mint-soft p-4 text-mint-ink dark:text-mint-dark">
        <dt className="text-sm">Nombre</dt><dd className="min-w-0 break-words font-semibold">{datos.nombre.trim()}</dd>
        <dt className="text-sm">Teléfono</dt><dd className="min-w-0 break-words font-semibold">{tel ? telefonoLegible(tel) : datos.telefono}</dd>
        <dt className="text-sm">PIN</dt><dd className="font-mono text-xl font-bold tracking-widest">{datos.pin}</dd>
      </dl>
      <p className="text-sm text-muted">Ingresa con su teléfono y su PIN. En ese dispositivo, después solo se solicita el PIN.</p>
      <div className="flex justify-end"><Button type="button" variant="primary" onClick={onCerrar}>Entendido</Button></div>
    </Hoja>
  );
}
