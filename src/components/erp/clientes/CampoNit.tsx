/**
 * CampoNit.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir si la factura sale como Consumidor final o con NIT;
 *            el NIT se pide solo en el segundo caso.
 *
 * POR QUÉ EXISTE: «Vacío = CF» no se entendía (cliente, 27-dic-2026).
 *
 * DEPENDE DE: components/ui (CampoSelect, Input), lib/clientesVenta.ts
 * USADO EN:   components/erp/clientes/HojaDatosCliente.tsx,
 *             components/erp/vender/HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import { limpiarNitCliente } from '@/lib/clientesVenta';

const OPCIONES = [
  { valor: 'cf', texto: 'Consumidor final (CF)' },
  { valor: 'nit', texto: 'Ingresar NIT' },
];

// valor: el NIT, o vacío para Consumidor final.
export function CampoNit({ valor, onCambiar }: { valor: string; onCambiar: (nit: string) => void }) {
  const [conNit, setConNit] = useState(() => limpiarNitCliente(valor) !== 'CF');
  const elegir = (opcion: string) => {
    setConNit(opcion === 'nit');
    if (opcion === 'cf') onCambiar('');
  };
  return (
    <div className="flex flex-col gap-3">
      <CampoSelect label="Factura" value={conNit ? 'nit' : 'cf'} opciones={OPCIONES} onChange={elegir} />
      {conNit && (
        <Input label="NIT" value={valor} onChange={(e) => onCambiar(e.target.value)} placeholder="Ej. 1234567K" autoComplete="off"
          hint="Sin guiones. Si lo deja vacío, sale como Consumidor final." />
      )}
    </div>
  );
}
