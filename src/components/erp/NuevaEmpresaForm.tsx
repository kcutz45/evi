/**
 * NuevaEmpresaForm.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El Dueño crea una empresa (abarrotería, granos, calzado,
 *            farmacia). El servidor la deja lista para vender:
 *            ubicaciones, cuentas, cajón, lista de precios y límites.
 *
 * POR QUÉ EXISTE: Es lo primero que hace el Dueño en una base nueva;
 *            sin empresa no hay nada más que mostrar.
 *
 * DEPENDE DE: lib/empresaSchema.ts, hooks/useZodForm.ts
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useZodForm } from '@/hooks/useZodForm';
import { empresaSchema } from '@/lib/empresaSchema';
import { NOMBRE_RUBRO, RUBROS, type NuevaEmpresa } from '@/types/erp';

interface NuevaEmpresaFormProps {
  onCrear: (nueva: NuevaEmpresa) => Promise<string>;
  primera?: boolean;
}

interface CampoRubroProps {
  value: string;
  error?: string;
  onChange: (valor: string) => void;
  onBlur: () => void;
}

function CampoRubro({ value, error, onChange, onBlur }: CampoRubroProps) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-muted">
      Rubro
      <select value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}
        className="rounded-tile bg-surface px-3.5 py-3 text-base font-normal text-dark ring-1 ring-line">
        <option value="">Seleccione…</option>
        {RUBROS.map((r) => <option key={r} value={r}>{NOMBRE_RUBRO[r]}</option>)}
      </select>
      {error && <span className="text-xs font-medium text-gold-dark">{error}</span>}
    </label>
  );
}

// Envía y guarda el estado de "creando…" y el error del servidor.
function useEnvioEmpresa(onCrear: NuevaEmpresaFormProps['onCrear']) {
  const form = useZodForm(empresaSchema, { codigo: '', nombre: '', nit: '', rubro: '' });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const datos = form.enviar();
    if (!datos) return;
    setEnviando(true);
    setError(null);
    try {
      await onCrear(datos);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible crear la empresa.');
    } finally {
      setEnviando(false);
    }
  };
  return { form, enviando, error, enviar };
}

export function NuevaEmpresaForm({ onCrear, primera = false }: NuevaEmpresaFormProps) {
  const { form, enviando, error, enviar } = useEnvioEmpresa(onCrear);

  const campo = (nombre: 'codigo' | 'nombre' | 'nit') => ({
    value: form.valores[nombre],
    error: form.errores[nombre],
    onChange: (e: { target: { value: string } }) => form.cambiar(nombre, e.target.value),
    onBlur: () => form.salir(nombre),
  });

  return (
    <Card className="mx-auto mt-6 max-w-lg p-6">
      <h1 className="text-xl font-semibold tracking-tight">{primera ? 'Cree su primera empresa' : 'Nueva empresa'}</h1>
      <p className="mb-5 mt-1 text-sm font-normal text-muted">
        Queda lista para vender: tienda, bodega, cajón, lista de precios y los límites del Gerente.
      </p>
      <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-4" noValidate>
        <Input label="Nombre" placeholder="Abarrotería Central" {...campo('nombre')} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Código corto" placeholder="ABA" maxLength={6} {...campo('codigo')} />
          <Input label="NIT" placeholder="1234567K" inputMode="text" {...campo('nit')} />
        </div>
        <CampoRubro value={form.valores.rubro} error={form.errores.rubro}
          onChange={(v) => form.cambiar('rubro', v)} onBlur={() => form.salir('rubro')} />
        {error && <p role="alert" className="text-sm font-medium text-gold-dark">{error}</p>}
        <Button type="submit" disabled={enviando} fullWidth>{enviando ? 'Creando…' : 'Crear empresa'}</Button>
      </form>
    </Card>
  );
}
