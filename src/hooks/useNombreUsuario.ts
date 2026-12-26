/**
 * useNombreUsuario.ts
 *
 * PROPÓSITO:  El nombre de quien tiene la sesión abierta.
 * POR QUÉ EXISTE: Al recibir mercadería la base guarda a esa persona como quien recibió
 *             (purchase_receipts.confirmed_by); la pantalla lo muestra antes de guardar.
 * DEPENDE DE: hooks/useAuth.ts
 * USADO EN:   compras/comprar/FlujoComprar.tsx, app/(erp)/compras/recibir/page.tsx
 */
'use client';

import { useAuth } from './useAuth';

export function useNombreUsuario(): string {
  const { usuario, perfil } = useAuth();
  return perfil?.fullName || usuario?.email?.split('@')[0] || 'Usuario actual';
}
