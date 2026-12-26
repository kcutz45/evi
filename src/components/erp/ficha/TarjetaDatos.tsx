/**
 * TarjetaDatos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta de solo lectura: título, renglones «dato · valor» y su botón Editar.
 *
 * POR QUÉ EXISTE: Los datos se consultan aquí y se cambian en su hoja, para no editar por accidente.
 *
 * DEPENDE DE: ui/Button
 * USADO EN:   DatosClienteFicha.tsx, DatosProveedor.tsx
 * ---------------------------------------------------------------
 */
import { PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TARJETA_FICHA } from '../productos/ficha/estilosFicha';

export const SIN_DATO = 'Sin registrar';

export function TarjetaDatos({ titulo, renglones, onEditar }: { titulo: string; renglones: [string, string][]; onEditar?: () => void }) {
  return (
    <section className={TARJETA_FICHA} aria-label={titulo}>
      <div className="flex min-h-11 items-center justify-between gap-3 lg:min-h-10">
        <h2 className="font-semibold">{titulo}</h2>
        {onEditar && <Button variant="soft" icon={<PencilLine size={16} aria-hidden />} onClick={onEditar} aria-label={`Editar ${titulo.toLowerCase()}`}>Editar</Button>}
      </div>
      <dl className="flex flex-col divide-y divide-line">
        {renglones.map(([texto, valor]) => (
          <div key={texto} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <dt className="text-muted">{texto}</dt>
            <dd className="min-w-0 break-words text-right font-semibold">{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
