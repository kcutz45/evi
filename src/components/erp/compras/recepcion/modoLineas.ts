/**
 * modoLineas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Dice a las filas de productos (FilaRecepcion, ticket,
 *            bonificaciones, resumen) si se está recibiendo o pidiendo.
 *
 * POR QUÉ EXISTE: El pedido (docs/ERP_PEDIDOS.md) usa las mismas filas
 *            que la recepción, con bonificaciones en el mismo ticket.
 *            Al pedir no hay lote ni vencimiento y los textos cambian
 *            («¿Qué entrega de bonificación?»). Un contexto evita pasar la
 *            marca por cada componente.
 *
 * USADO EN:   components/erp/compras/recepcion/*,
 *             components/erp/compras/pedidos/AsistentePedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { createContext, useContext } from 'react';

export type ModoLineas = 'recibir' | 'pedir';

export const ModoLineasContext = createContext<ModoLineas>('recibir');

// true = filas de un pedido: sin lote, textos de «pedir».
export const useAlPedir = () => useContext(ModoLineasContext) === 'pedir';
