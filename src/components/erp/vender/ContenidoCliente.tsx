/**
 * ContenidoCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo de adentro de «elegir cliente»: la búsqueda o el alta rápida, y
 *            su error.
 *
 * POR QUÉ EXISTE: Separa buscar y registrar del marco de la ventana.
 *
 * DEPENDE DE: BuscarClienteVenta.tsx, clientes/CampoNit, clientes/CampoTipoPrecio, hooks/useElegirCliente.ts
 * USADO EN:   HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { ElegirClienteHook } from '@/hooks/useElegirCliente';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import type { ClienteVenta } from '@/types/ventas';
import { CampoNit } from '../clientes/CampoNit';
import { CampoTipoPrecio } from '../clientes/CampoTipoPrecio';
import { BuscarClienteVenta, PIE_HOJA } from './BuscarClienteVenta';

function AltaRapida({ e }: { e: ElegirClienteHook }) {
  const { forma, guardando } = e;
  return (
    <div className="flex flex-col gap-3">
      <CampoNit valor={forma.nit} onCambiar={(nit) => e.cambiar({ nit })} />
      <Input label="Nombre o razón social" placeholder="Ej. Juan Pérez" value={forma.nombre} autoFocus={tieneMouse()} onChange={(x) => e.cambiar({ nombre: x.target.value })} />
      <Input label="Teléfono (opcional)" placeholder="Ej. 5512-3456" value={forma.telefono} onChange={(x) => e.cambiar({ telefono: x.target.value })} />
      <CampoTipoPrecio tipo={e.tipoPrecio} valor={forma.listaPrecio ?? ''} onCambiar={(listaPrecio) => e.cambiar({ listaPrecio })} />
      <div className={cn('flex items-center justify-between gap-2', PIE_HOJA)}>
        <Button type="button" variant="ghost" onClick={e.volver} disabled={guardando}>Volver</Button>
        <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cliente'}</Button>
      </div>
    </div>
  );
}

export function ContenidoCliente({ e, actual, onCerrar }: { e: ElegirClienteHook; actual: ClienteVenta | null; onCerrar: () => void }) {
  return (
    <>
      {e.creando ? <AltaRapida e={e} /> : (
        <BuscarClienteVenta texto={e.texto} buscando={e.buscando} opciones={e.opciones} cursor={e.cursor} actual={actual}
          onTexto={e.setTexto} onCursor={e.setCursor} onEnterCampo={e.alEnter} onElegir={e.elegir} onNuevo={e.abrirNuevo} onCerrar={onCerrar} />
      )}
      {e.error && (
        <p role="alert" className="flex items-center justify-between gap-2 rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
          <span>{e.error}</span>
          {!e.creando && <button type="button" onClick={e.recargar} className="underline">Reintentar</button>}
        </p>
      )}
    </>
  );
}
