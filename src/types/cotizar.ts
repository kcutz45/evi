/**
 * cotizar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto que se dejó para cotizar y el costo que dio cada proveedor.
 *
 * POR QUÉ EXISTE: Lo comparten el servicio, el gancho y las pantallas de la lista del día.
 *
 * DEPENDE DE: nada
 * USADO EN:   services/erp/cotizarService.ts, lib/cotizar.ts, hooks/useCotizar.ts
 * ---------------------------------------------------------------
 */

export interface CostoCotizado {
  proveedorId: string;
  proveedor: string;
  // Por presentación, como lo dijo el proveedor.
  costo: number;
}

export interface Cotizacion {
  id: string;
  varianteId: string;
  presentacionId: string;
  cantidad: number;
  desde: string;
  // El menor primero.
  costos: CostoCotizado[];
}
