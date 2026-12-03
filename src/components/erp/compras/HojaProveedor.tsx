/**
 * HojaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para crear o editar un proveedor: nombre, NIT (o CF),
 *            teléfono, a quién se le habla, a cuántos días se le paga y
 *            qué documento da (factura, de pequeño contribuyente o nada).
 *
 * POR QUÉ EXISTE: Se abre desde Proveedores y desde la recepción
 *            ("el camión ya llegó y el proveedor no está"): se crea ahí
 *            mismo sin perder lo que ya se anotó. Solo pinta; guardar
 *            lo hace hooks/useProveedores.ts.
 *
 * USADO EN:   components/erp/compras/ListaProveedores.tsx,
 *             components/erp/compras/recepcion/PasoProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { FormAlert } from '@/components/auth/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import type { ErroresProveedor, ResultadoProveedor } from '@/hooks/useProveedores';
import { cn } from '@/lib/cn';
import { aForma, FORMA_PROVEEDOR_VACIA, TEXTO_DOCUMENTO } from '@/lib/proveedores';
import type { DocumentoProveedor, FormaProveedorDatos, Proveedor } from '@/types/compras';

interface HojaProveedorProps {
  // null = proveedor nuevo.
  proveedor: Proveedor | null;
  enviando: boolean;
  onGuardar: (datos: FormaProveedorDatos) => Promise<ResultadoProveedor>;
  // Recibe el proveedor guardado (la recepción lo deja elegido).
  onListo: (p: Proveedor) => void;
  onCerrar: () => void;
}

const DOCUMENTOS = Object.keys(TEXTO_DOCUMENTO) as DocumentoProveedor[];

// Se elige una vez: decide si al recibir se le quita el IVA al costo.
function QueDa({ valor, onCambiar }: { valor: DocumentoProveedor; onCambiar: (d: DocumentoProveedor) => void }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-bold text-muted">¿Qué te da cuando le comprás?</legend>
      <div className="grid grid-cols-3 gap-2">
        {DOCUMENTOS.map((d) => (
          <button key={d} type="button" role="radio" aria-checked={valor === d} onClick={() => onCambiar(d)}
            className={cn('rounded-tile px-2 py-2.5 text-center text-sm font-extrabold ring-1 transition', valor === d ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface ring-line hover:ring-dark')}>
            {TEXTO_DOCUMENTO[d].nombre}
          </button>
        ))}
      </div>
      <span className="text-xs font-bold text-muted-soft">{TEXTO_DOCUMENTO[valor].ayuda}</span>
    </fieldset>
  );
}

export function HojaProveedor({ proveedor, enviando, onGuardar, onListo, onCerrar }: HojaProveedorProps) {
  const [datos, setDatos] = useState<FormaProveedorDatos>(proveedor ? aForma(proveedor) : FORMA_PROVEEDOR_VACIA);
  const [errores, setErrores] = useState<ErroresProveedor>({});
  const [general, setGeneral] = useState<string | null>(null);
  const campo = (k: Exclude<keyof FormaProveedorDatos, 'documento'>) => ({
    value: datos[k], error: errores[k],
    onChange: (e: { target: { value: string } }) => setDatos((d) => ({ ...d, [k]: e.target.value })),
  });
  const guardar = async () => {
    const r = await onGuardar(datos);
    if (r.ok) return onListo(r.proveedor);
    setErrores(r.errores);
    setGeneral(r.general ?? null);
  };
  return (
    <Hoja titulo={proveedor ? 'Editar proveedor' : 'Nuevo proveedor'} subtitulo="Lo que necesitás para recibirle y pagarle."
      onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Input label="Nombre" placeholder="Ej. Distribuidora La Fe" autoFocus {...campo('nombre')} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="NIT" placeholder="CF o 1234567K" hint="Sin guion. Si no tiene, dejá CF." {...campo('nit')} />
        <Input label="Días de crédito" inputMode="numeric" hint="0 = de contado" {...campo('diasCredito')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Teléfono" inputMode="tel" placeholder="5555 5555" {...campo('telefono')} />
        <Input label="Contacto" placeholder="Quién te atiende" {...campo('contacto')} />
      </div>
      <QueDa valor={datos.documento} onCambiar={(documento) => setDatos((d) => ({ ...d, documento }))} />
      <FormAlert message={general} />
      <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar proveedor'}</Button>
    </Hoja>
  );
}
