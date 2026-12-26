/**
 * historialCompras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Compras con sus renglones: las que hizo un cliente o las que se le hicieron a un proveedor.
 *
 * POR QUÉ EXISTE: Cliente y proveedor muestran el mismo historial con otro dato detrás.
 *
 * DEPENDE DE:nada
 * USADO EN:  services/erp/historialClienteService.ts, historialProveedorService.ts, lib/historialCompras.ts, components/erp/clientes
 * ---------------------------------------------------------------
 */
export interface RenglonCompra {
  id: string;
  // Producto y presentación juntos: agrupa lo que más lleva.
  clave: string;
  descripcion: string;
  presentacion: string;
  cantidad: number;
  total: number;
  // Vino gratis (solo compras a proveedor).
  bonificacion?: boolean;
}

export interface CompraHistorial {
  id: string;
  numero: string | null;
  fecha: string;
  total: number;
  // Lo que todavía falta por pagar de esta venta.
  pendiente: number;
  renglones: RenglonCompra[];
}

export interface ProductoComprado {
  clave: string;
  descripcion: string;
  presentacion: string;
  cantidad: number;
  total: number;
  // En cuántas compras distintas aparece.
  veces: number;
}

// Lo que se le compró a un proveedor: cada renglón trae además su costo.
export interface RenglonProveedor extends RenglonCompra {
  productoId: string;
  varianteId: string;
  // Unidades de la presentación: para comparar cajas con unidades.
  factor: number;
  // Por presentación, como lo cobró el proveedor.
  costo: number;
}

export interface CompraProveedor extends CompraHistorial { renglones: RenglonProveedor[] }

export interface PrecioProveedor {
  clave: string;
  productoId: string;
  descripcion: string;
  presentacion: string;
  costo: number;
  fecha: string;
  // El precio distinto que tenía antes; null si no ha cambiado.
  anterior: number | null;
  // Otro proveedor que lo dio más barato la última vez, llevado a esta presentación.
  masBarato: { proveedor: string; costo: number } | null;
}
