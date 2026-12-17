/**
 * CostoEstimado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campo para escribir o corregir el costo estimado de un
 *            producto que todavía no tiene existencia.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) poder poner un costo
 *            aunque todavía no se haya comprado; la primera compra lo
 *            reemplaza. Con existencia el costo sale de las compras.
 *
 * DEPENDE DE: lib/formatCurrency.ts, components/ui/{Input,Button}
 * USADO EN:   components/erp/productos/CostoProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { escribirMonto, leerMonto } from '@/lib/formatCurrency';

interface CostoEstimadoProps {
  base: string;
  actual: number;
  onGuardar: (costo: number) => Promise<void>;
}

export function CostoEstimado({ base, actual, onGuardar }: CostoEstimadoProps) {
  const [texto, setTexto] = useState(actual > 0 ? actual.toFixed(2) : '');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const costo = leerMonto(texto);
    if (costo === null) { setError('Escribí un costo como 8.50.'); return; }
    setError(null);
    setEnviando(true);
    try { await onGuardar(costo); } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo guardar.'); } finally { setEnviando(false); }
  };
  return (
    <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line sm:flex-row sm:items-end">
      <div className="min-w-0 flex-1">
        <Input label={`Costo estimado por ${base}`} inputMode="decimal" value={texto} error={error ?? undefined}
          onChange={(e) => setTexto(escribirMonto(e.target.value, texto))} icon={<span className="text-sm font-medium text-muted">Q</span>}
          hint="Todavía no hay existencia. La primera compra lo reemplaza por el costo real." />
      </div>
      <Button type="submit" variant="soft" disabled={enviando} className="sm:mb-6">{enviando ? 'Guardando…' : 'Guardar costo'}</Button>
    </form>
  );
}
