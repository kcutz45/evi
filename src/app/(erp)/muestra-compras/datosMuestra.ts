/**
 * datosMuestra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Datos ficticios para /muestra-compras: ubicaciones,
 *            líneas de Nueva compra y compras En ruta (1 y 40 filas,
 *            nombres de ~60 letras y montos Q1,234,567.89).
 *
 * POR QUÉ EXISTE: Puntos 68 y 69 de docs/ANTIGRAVITY_TAREAS.md. Sin
 *            tocar Supabase.
 *
 * DEPENDE DE: lib/nuevaCompra.ts, lib/comprasEnRuta.ts
 * USADO EN:   app/(erp)/muestra-compras/VistaMuestraCompras.tsx
 * ---------------------------------------------------------------
 */
// TEMPORAL: la borra Claude al revisar la duodécima ronda

import type { CompraEnRuta, EstadoPagoEnRuta, ProductoEnRuta } from '@/lib/comprasEnRuta';
import type { DatosNuevaCompra, LineaNuevaCompra, UbicacionCompra } from '@/lib/nuevaCompra';

export const HOY_MUESTRA = '2026-12-17';

export const UBICACIONES_MUESTRA: readonly UbicacionCompra[] = [
  { id: 'tienda-1', nombre: 'Tienda Central', vendible: true, tipo: 'tienda' },
  { id: 'bodega-1', nombre: 'Bodega Principal', vendible: true, tipo: 'bodega' },
  { id: 'bodega-2', nombre: 'Bodega Norte (reserva)', vendible: false, tipo: 'bodega' },
];

const nLargo = (base: string, i: number) =>
  `${base} importada de presentación grande número ${String(i + 1).padStart(2, '0')} edición especial`;

export const LINEAS_NUEVA_COMPRA_MUESTRA: LineaNuevaCompra[] = [
  {
    clave: 'l-1',
    productoId: 'prod-1',
    productoNombre: nLargo('Bebida hidratante sabor naranja tropical', 0),
    presentacionNombre: 'Fardo 24',
    factor: 24,
    cantidad: 10,
    costoUnitario: 123456.78,
    subtotal: 1234567.89,
    bonificaciones: 2,
  },
  {
    clave: 'l-2',
    productoId: 'prod-2',
    productoNombre: 'Galleta crujiente sabor chocolate paquete 12 unidades',
    presentacionNombre: 'Caja 12',
    factor: 12,
    cantidad: 15,
    costoUnitario: 84,
    subtotal: 1260,
    bonificaciones: 0,
  },
];

export const BASE_NUEVA_COMPRA: Omit<DatosNuevaCompra, 'tipo' | 'destinoId' | 'destinoNombre' | 'destinoVendible' | 'fechaLlegada' | 'formaPagoPrevista'> = {
  proveedorId: 'prov-1',
  proveedorNombre: 'Distribuidora Centroamericana de Alimentos y Bebidas S.A.',
  proveedorSinRegistrar: false,
  lineas: LINEAS_NUEVA_COMPRA_MUESTRA,
  total: 1235827.89,
};

function productosRutaDe(i: number): ProductoEnRuta[] {
  return [
    {
      id: `pr-${i}-1`,
      nombre: nLargo('Refresco familiar sabor limón natural', i),
      presentacion: 'Fardo 24',
      cantidadPedida: 10 + (i % 5),
      cantidadRecibida: i % 4 === 2 ? 4 : 0,
      costoUnitario: i === 0 ? 123456.78 : 88.5,
      bonificacion: false,
    },
    {
      id: `pr-${i}-2`,
      nombre: 'Agua purificada 600 ml bonificación promocional',
      presentacion: 'Bandeja 12',
      cantidadPedida: 2,
      cantidadRecibida: 0,
      costoUnitario: 0,
      bonificacion: true,
    },
  ];
}

const PAGOS: EstadoPagoEnRuta[] = ['credito', 'pagada', 'pendiente_documento'];
const FECHAS_ESPERADAS = ['2026-12-15', '2026-12-17', '2026-12-19', '2026-12-22'];

export const COMPRAS_EN_RUTA_40: CompraEnRuta[] = Array.from({ length: 40 }, (_, i) => ({
  id: `ruta-${i + 1}`,
  numero: i % 2 === 0 ? `PED-${String(120 + i).padStart(6, '0')}` : `CD-${String(45 + i).padStart(6, '0')}`,
  origen: i % 2 === 0 ? 'pedido' : 'compra_directa',
  proveedor: i === 0
    ? 'Distribuidora Mayorista del Altiplano y Pacífico de Guatemala S.A.'
    : `Distribuidora Proveedora ${String(i + 1).padStart(2, '0')}`,
  destinoNombre: i % 3 === 0 ? 'Bodega Principal' : 'Tienda Central',
  fechaCompra: '2026-12-12',
  fechaEsperada: FECHAS_ESPERADAS[i % FECHAS_ESPERADAS.length] ?? '2026-12-17',
  total: i === 0 ? 1234567.89 : 1450.5 + i * 110,
  estadoPago: PAGOS[i % PAGOS.length] ?? 'credito',
  etapa: i % 4 === 2 ? 2 : 1,
  productos: productosRutaDe(i),
}));
