/**
 * ComprasCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Compras del cliente: cuánto, cuándo y qué ha comprado.
 *
 * POR QUÉ EXISTE: La cuenta solo mostraba la deuda, no el valor del cliente.
 *
 * DEPENDE DE: hooks/useComprasCliente.ts, ficha/HistorialCompras.tsx
 * USADO EN:   PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useComprasCliente } from '@/hooks/useComprasCliente';
import { HistorialCompras } from '../../ficha/HistorialCompras';

export function ComprasCliente({ companyId, clienteId }: { companyId: string; clienteId: string }) {
  return <HistorialCompras c={useComprasCliente(companyId, clienteId)} tituloProductos="Productos que más lleva" />;
}
