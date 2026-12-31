/**
 * HojaDatosNegocio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cambiar el nombre y el NIT del negocio.
 *
 * POR QUÉ EXISTE: Al registrarse el NIT queda en «CF» (48_registro.sql) y no
 *            había dónde corregirlo.
 *
 * DEPENDE DE: lib/empresaSchema.ts, hooks/useZodForm.ts
 * USADO EN:   ./PantallaConfiguracion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useZodForm } from '@/hooks/useZodForm';
import { datosNegocioSchema } from '@/lib/empresaSchema';
import type { DatosNegocio, Empresa } from '@/types/erp';
import { AvisoCampo } from '../gastos/CamposGasto';

interface HojaDatosNegocioProps {
  empresa: Empresa;
  enviando: boolean;
  error: string | null;
  onGuardar: (datos: DatosNegocio) => Promise<boolean>;
  onCerrar: () => void;
}

export function HojaDatosNegocio({ empresa, enviando, error, onGuardar, onCerrar }: HojaDatosNegocioProps) {
  const form = useZodForm(datosNegocioSchema, { nombre: empresa.nombre, nit: empresa.nit });
  const guardar = async () => {
    const datos = form.enviar();
    if (datos && !enviando && await onGuardar(datos)) onCerrar();
  };
  const campo = (nombre: 'nombre' | 'nit') => ({
    value: form.valores[nombre], error: form.errores[nombre],
    onChange: (e: { target: { value: string } }) => form.cambiar(nombre, e.target.value), onBlur: () => form.salir(nombre),
  });
  return (
    <Hoja lateral titulo="Datos del negocio" onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Input label="Nombre" maxLength={80} {...campo('nombre')} />
      <Input label="NIT" placeholder="1234567K" {...campo('nit')} />
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={error} />
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </Hoja>
  );
}
