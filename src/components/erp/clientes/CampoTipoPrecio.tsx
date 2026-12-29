/**
 * CampoTipoPrecio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir con qué precio se le vende al cliente, o crear un tipo
 *            nuevo (Mayorista, Tienda…) sin salir de la hoja.
 *
 * POR QUÉ EXISTE: Había que ir a Productos, Listas de precios, y se perdía
 *            lo escrito (dueño, 27-dic-2026).
 *
 * DEPENDE DE: hooks/useTipoPrecio.ts, components/ui (CampoSelect, Input, Button)
 * USADO EN:   components/erp/clientes/HojaDatosCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import type { TipoPrecio } from '@/hooks/useTipoPrecio';

const MAX_NOMBRE = 40;

function NuevoTipo({ tipo, onCreado, onCerrar }: { tipo: TipoPrecio; onCreado: (id: string) => void; onCerrar: () => void }) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string>();
  const [creando, setCreando] = useState(false);
  const crear = async () => {
    if (creando) return;
    setCreando(true);
    const r = await tipo.crear(nombre);
    setCreando(false);
    if (r.ok) onCreado(r.id); else setError(r.error);
  };
  return (
    <div className="flex flex-col gap-3 rounded-card bg-light p-3 ring-1 ring-line">
      {/* Enter crea el tipo; no guarda todavía el cliente. */}
      <Input label="Nombre del tipo de precio" autoFocus value={nombre} maxLength={MAX_NOMBRE} placeholder="Mayorista" autoComplete="off" error={error}
        onChange={(e) => { setNombre(e.target.value); setError(undefined); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void crear(); } }} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="button" variant="soft" disabled={creando} onClick={() => void crear()}>{creando ? 'Creando…' : 'Crear'}</Button>
      </div>
    </div>
  );
}

export function CampoTipoPrecio({ tipo, valor, onCambiar }: { tipo: TipoPrecio; valor: string; onCambiar: (v: string) => void }) {
  const [creando, setCreando] = useState(false);
  const [nuevo, setNuevo] = useState<string | null>(null);
  // null = su rol no cambia precios.
  if (!tipo.opciones) return null;
  return (
    <div className="flex flex-col gap-2">
      <CampoSelect label="Tipo de precio" value={valor} opciones={tipo.opciones} onChange={onCambiar}
        hint={nuevo && nuevo === valor ? 'Póngale precio en cada producto. Mientras tanto se cobra el precio Público.' : 'Precio aplicado en sus ventas.'} />
      {creando
        ? <NuevoTipo tipo={tipo} onCerrar={() => setCreando(false)} onCreado={(id) => { onCambiar(id); setNuevo(id); setCreando(false); }} />
        : (
          <button type="button" onClick={() => setCreando(true)} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline dark:text-dark lg:min-h-0">
            <Plus size={16} aria-hidden /> Crear tipo de precio
          </button>
        )}
    </div>
  );
}
