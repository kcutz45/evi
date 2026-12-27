/**
 * useClienteDeVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El cliente de la venta actual y su lista de precios. Si ya
 *            hay productos en el ticket y el cliente tiene otra lista, los
 *            vuelve a pedir con sus precios.
 *
 * POR QUÉ EXISTE: Antes pedía vaciar el ticket para vender a un
 *            Mayorista. confirm_sale cobra con la lista del cliente, así
 *            que la pantalla nunca puede quedar con los precios de otra.
 *
 * DEPENDE DE: hooks/useTicketMadre.ts, lib/cantidadTicket.ts, services/erp/ventaService.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import type { TicketMadreHook } from '@/hooks/useTicketMadre';
import { idsDeProductos } from '@/lib/cantidadTicket';
import { productosConLista } from '@/services/erp/ventaService';
import type { ClienteVenta } from '@/types/ventas';

const SIN_CAMBIO = 'No fue posible cambiar los precios del ticket. Vuelva a seleccionar al cliente.';

export function useClienteDeVenta(companyId: string, ticket: TicketMadreHook, setAviso: (a: string | null) => void) {
  const [cliente, setCliente] = useState<ClienteVenta | null>(null);
  const [confirmado, setConfirmado] = useState(false);
  const [cambiando, setCambiando] = useState(false);
  const pedido = useRef(0);
  const lista = cliente?.listaPrecioId ?? null;

  const seleccionar = async (c: ClienteVenta | null, alCambiarLista: () => void) => {
    const n = ++pedido.current;
    const nueva = c?.listaPrecioId ?? null;
    setConfirmado(true);
    if (nueva !== lista && ticket.piezas > 0) {
      setCambiando(true);
      const productos = await productosConLista(companyId, idsDeProductos(ticket.ticket), nueva).catch(() => null);
      if (n !== pedido.current) return;
      setCambiando(false);
      if (!productos || !ticket.ponerPrecios(productos)) return setAviso(SIN_CAMBIO);
    }
    setCambiando(false);
    if (nueva !== lista) alCambiarLista();
    setCliente(c);
  };
  const soltar = () => { pedido.current++; setCliente(null); setConfirmado(false); setCambiando(false); };
  return { cliente, lista, confirmado, cambiando, seleccionar, soltar };
}
