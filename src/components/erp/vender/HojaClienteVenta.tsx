/**
 * HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana (F8, o desde el cobro) para elegir un cliente por NIT o
 *            nombre, seguir como Consumidor final o registrar uno nuevo.
 *
 * POR QUÉ EXISTE: Parte D (docs/ERP_VENTAS.md §2). Salta sola con el primer producto
 *            (dueño, 28-dic-2026). Enter sin escribir sigue como Consumidor final.
 *
 * DEPENDE DE: components/ui/Hoja, ContenidoCliente.tsx, hooks/useElegirCliente.ts
 * USADO EN:   components/erp/vender/VentanasVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Hoja } from '@/components/ui/Hoja';
import { useElegirCliente } from '@/hooks/useElegirCliente';
import type { ClienteVenta } from '@/types/ventas';
import { ContenidoCliente } from './ContenidoCliente';

interface HojaClienteVentaProps {
  companyId: string;
  actual: ClienteVenta | null;
  puedePrecios: boolean;
  onElegir: (cliente: ClienteVenta | null) => void;
  onCerrar: () => void;
  // Si la pistola lee un producto con la ventana abierta, va a la venta.
  onEscanear?: (codigo: string) => void;
}

export function HojaClienteVenta({ companyId, actual, puedePrecios, onElegir, onCerrar, onEscanear }: HojaClienteVentaProps) {
  const e = useElegirCliente(companyId, puedePrecios, (c) => { onElegir(c); onCerrar(); },
    onEscanear && ((codigo) => { onCerrar(); onEscanear(codigo); }));
  return (
    <Hoja titulo={e.creando ? 'Nuevo cliente' : '¿Quién compra?'} subtitulo={e.creando ? 'Queda guardado para futuras ventas.' : 'Busque por NIT o nombre.'}
      onCerrar={onCerrar} onEnviar={e.creando ? () => void e.guardarNuevo() : undefined}>
      <ContenidoCliente e={e} actual={actual} onCerrar={onCerrar} />
    </Hoja>
  );
}
