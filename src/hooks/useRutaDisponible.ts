/**
 * useRutaDisponible.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Dice si la base ya deja «Realizar una compra» (60_compra_en_ruta.sql).
 *
 * POR QUÉ EXISTE: La opción sale como «Próximamente» hasta que se corre ese SQL; después
 *            se activa sola, sin publicar de nuevo.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/rutaService.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
import { seguimientoPedidos } from '@/services/erp/rutaService';
import { useAsyncData } from './useAsyncData';

export function useRutaDisponible(companyId: string) {
  const carga = useAsyncData<boolean>(async () => (await seguimientoPedidos(companyId)) !== null, false, companyId);
  return { disponible: carga.data, isLoading: carga.isLoading };
}
