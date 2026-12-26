/**
 * HojaPresentacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Panel para agregar una presentación o corregir su nombre y cuánto contiene.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026) no podía arreglar el contenido de una caja después de crear el producto.
 *
 * DEPENDE DE: ui/Hoja, lib/presentaciones.ts, lib/fichaCosto.ts
 * USADO EN:   productos/CostoProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { FormAlert } from '@/components/auth/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { enPlural } from '@/lib/catalogo';
import type { FilaPresentacion } from '@/lib/fichaCosto';
import { validarPresentacion, type ErroresPresentacion, type FormaPresentacion, type PresentacionAGuardar } from '@/lib/presentaciones';
import { nuevoUuid } from '@/lib/uuid';

interface HojaPresentacionProps {
  // null = nueva.
  f: FilaPresentacion | null;
  base: string;
  esBase: boolean;
  // Cambiar el contenido cambia lo que vale cada unidad: pide manejar precios.
  puedePrecios: boolean;
  onGuardar: (clave: string, p: PresentacionAGuardar) => Promise<void>;
  onCerrar: () => void;
}

function useFormaPresentacion({ f, onGuardar, onCerrar }: HojaPresentacionProps) {
  const [forma, setForma] = useState<FormaPresentacion>({ nombre: f?.nombre ?? '', contenido: f ? String(f.factor) : '', precio: '' });
  const [errores, setErrores] = useState<ErroresPresentacion>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [clave, setClave] = useState(nuevoUuid);
  const campo = (k: keyof FormaPresentacion) => ({
    value: forma[k], error: errores[k],
    onChange: (e: { target: { value: string } }) => { setForma((x) => ({ ...x, [k]: e.target.value })); setClave(nuevoUuid()); },
  });
  const guardar = async () => {
    const v = validarPresentacion(forma, f?.id ?? null);
    setErrores(v.ok ? {} : v.errores);
    if (!v.ok) return;
    setEnviando(true);
    setGeneral(null);
    try {
      await onGuardar(clave, v.datos);
      onCerrar();
    } catch (err) {
      setGeneral(err instanceof Error ? err.message : 'No fue posible guardar la presentación.');
      setEnviando(false);
    }
  };
  return { campo, general, enviando, guardar };
}

export function HojaPresentacion(p: HojaPresentacionProps) {
  const { campo, general, enviando, guardar } = useFormaPresentacion(p);
  const fijo = p.f !== null && (p.esBase || !p.puedePrecios);
  return (
    <Hoja lateral titulo={p.f ? 'Editar presentación' : 'Nueva presentación'} onCerrar={p.onCerrar} onEnviar={() => void guardar()}>
      <Input label="Nombre" placeholder="Ej. Caja" autoFocus {...campo('nombre')} />
      <Input label={`Contiene (${enPlural(2, p.base)})`} inputMode="decimal" placeholder="Ej. 12" disabled={fijo} {...campo('contenido')}
        hint={p.f && p.esBase ? 'Unidad base: siempre contiene 1' : undefined} />
      {!p.f && p.puedePrecios && <Input label="Precio de venta" inputMode="decimal" placeholder="Q 0.00" hint="Opcional" {...campo('precio')} />}
      {p.f && !fijo && <p className="text-sm text-muted">El cambio aplica desde ahora. Las ventas y compras anteriores conservan el contenido que tenían.</p>}
      <FormAlert message={general} />
      <Button type="submit" size="lg" fullWidth className="md:mt-auto" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar presentación'}</Button>
    </Hoja>
  );
}
