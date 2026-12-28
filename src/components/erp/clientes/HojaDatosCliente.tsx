/**
 * HojaDatosCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Crear un cliente o completar sus datos. Solo el nombre es
 *            obligatorio; NIT, teléfono y dirección se llenan cuando el
 *            cliente los dé.
 *
 * POR QUÉ EXISTE: Los clientes frecuentes casi nunca dan todo el primer
 *            día, y hay quien no deja su contacto (decidido con el dueño,
 *            7-dic-2026). Sin NIT, su factura sale a CF.
 *
 * DEPENDE DE: components/ui (Hoja, Input, Button), ./CampoNit.tsx, ./CampoTipoPrecio.tsx
 * USADO EN:   components/erp/clientes/PantallaClientes.tsx,
 *             components/erp/clientes/PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState, type ChangeEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import type { TipoPrecio } from '@/hooks/useTipoPrecio';
import type { FormaCliente } from '@/types/clientes';
import { CampoNit } from './CampoNit';
import { CampoTipoPrecio } from './CampoTipoPrecio';

interface HojaDatosClienteProps {
  titulo: string;
  inicial: FormaCliente;
  enviando: boolean;
  tipoPrecio: TipoPrecio;
  // Al completar uno que ya existe: su foto.
  foto?: ReactNode;
  onGuardar: (f: FormaCliente) => Promise<string | null>;
  onCerrar: () => void;
}

export function HojaDatosCliente({ titulo, inicial, enviando, tipoPrecio, foto, onGuardar, onCerrar }: HojaDatosClienteProps) {
  const [f, setF] = useState<FormaCliente>(inicial);
  const [error, setError] = useState<string | null>(null);
  const cambiar = (campo: keyof FormaCliente) => (e: ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [campo]: e.target.value }));
  const enviar = async () => {
    if (enviando) return;
    setError(null);
    const e = await onGuardar(f);
    if (e) setError(e); else onCerrar();
  };
  return (
    <Hoja titulo={titulo} subtitulo="Solo el nombre es obligatorio. Lo demás se puede completar después."
      onCerrar={onCerrar} onEnviar={() => void enviar()}>
      {foto}
      <Input label="Nombre" autoFocus value={f.nombre} onChange={cambiar('nombre')} placeholder="Doña Marta, la de la esquina" autoComplete="off" />
      <CampoTipoPrecio tipo={tipoPrecio} valor={f.listaPrecio ?? ''} onCambiar={(v) => setF((x) => ({ ...x, listaPrecio: v }))} />
      <CampoNit valor={f.nit} onCambiar={(nit) => setF((x) => ({ ...x, nit }))} />
      <Input label="Teléfono (opcional)" type="tel" inputMode="tel" value={f.telefono} onChange={cambiar('telefono')} placeholder="5555 1234" autoComplete="off" />
      <Input label="Dirección (opcional)" value={f.direccion} onChange={cambiar('direccion')} placeholder="Zona, colonia o referencia" autoComplete="off" />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </Hoja>
  );
}
