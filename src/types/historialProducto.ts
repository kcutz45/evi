/**
 * historialProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del historial de un producto: compras y precios.
 *
 * POR QUÉ EXISTE: Los comparten el servicio, los cálculos y las pestañas
 *            de la ficha sin depender unos de otros.
 *
 * DEPENDE DE: —
 * USADO EN:   services/erp/historialProductoService.ts,
 *             lib/historialProducto.ts, components/erp/productos/ficha/*
 * ---------------------------------------------------------------
 */
export interface CompraProducto {
  id: string;
  fecha: string;
  numero: string | null;
  proveedorId: string;
  proveedor: string;
  varianteId: string;
  presentacionId: string;
  cantidad: number;
  // En unidad base, para comparar una caja con una bolsa.
  unidades: number;
  costo: number;
  costoUnidad: number;
  bonificacion: boolean;
}

export interface CambioPrecio {
  id: string;
  fecha: string;
  listaId: string;
  presentacionId: string;
  varianteId: string | null;
  minimo: number;
  precio: number;
  anterior: number | null;
}

// Un proveedor al que ya se le compró el producto.
export interface ComparacionProveedor {
  id: string;
  nombre: string;
  ultimoCosto: number;
  ultimaFecha: string;
  menorCosto: number;
  compras: number;
  // El que tiene el último costo más bajo.
  mejor: boolean;
}
