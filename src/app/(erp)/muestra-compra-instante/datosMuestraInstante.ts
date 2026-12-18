/**
 * datosMuestraInstante.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los 7 casos de prueba ficticios para /muestra-compra-instante:
 *            contado, pago parcial, crédito, en ruta pagada por adelantado,
 *            régimen pequeño, total Q1,234,567.89 y caja cerrada.
 *
 * POR QUÉ EXISTE: Punto 80.5 de docs/ANTIGRAVITY_TAREAS.md.
 *
 * DEPENDE DE: lib/compraInstante.ts
 * USADO EN:   app/(erp)/muestra-compra-instante/VistaMuestraCompraInstante.tsx
 * ---------------------------------------------------------------
 */
import type { CuentaInstante, DatosCompraInstante, LineaInstante } from '@/lib/compraInstante';

export interface EscenarioInstante {
  id: string;
  etiqueta: string;
  pasoSugerido: number;
  datos: DatosCompraInstante;
}

const CUENTAS_ABIERTAS: CuentaInstante[] = [
  { id: 'c-caja', nombre: 'Caja Tienda', tipo: 'caja', cajaAbierta: true },
  { id: 'c-calle', nombre: 'Efectivo que llevaba', tipo: 'efectivo_calle' },
  { id: 'c-bi', nombre: 'Banco Industrial', tipo: 'banco' },
];

const CUENTAS_CAJA_CERRADA: CuentaInstante[] = [
  { id: 'c-caja', nombre: 'Caja Tienda', tipo: 'caja', cajaAbierta: false },
  { id: 'c-calle', nombre: 'Efectivo que llevaba', tipo: 'efectivo_calle' },
  { id: 'c-bi', nombre: 'Banco Industrial', tipo: 'banco' },
];

const LINEAS_BASE: LineaInstante[] = [
  { id: 'l1', producto: 'Golosina Señorial Surtida', presentacion: 'Caja', factor: 24, cantidad: 10, costoPresentacion: 180 },
  { id: 'l2', producto: 'COCA JUMBO 2.5 LT', presentacion: 'Fardo', factor: 6, cantidad: 10, costoPresentacion: 90 },
];

const BASE: DatosCompraInstante = {
  tipo: 'en_sitio',
  proveedorId: 'prov-1',
  proveedorNombre: 'Distribuidora Señorial, S. A.',
  regimen: 'general',
  destinoId: 'sede-tienda',
  destinoNombre: 'Tienda',
  fechaLlegada: '2026-12-20',
  lineas: LINEAS_BASE,
  modalidadPago: 'contado',
  cuentaId: 'c-bi',
  cuentas: CUENTAS_ABIERTAS,
  metodo: 'transferencia',
  referencia: 'TRF-88421',
  montoPagado: '',
  fechaVencimiento: '2027-01-17',
};

export const ESCENARIOS_COMPRA_INSTANTE: EscenarioInstante[] = [
  { id: 'contado', etiqueta: '1. Contado completo', pasoSugerido: 3, datos: BASE },
  {
    id: 'parcial',
    etiqueta: '2. Pago parcial',
    pasoSugerido: 3,
    datos: {
      ...BASE,
      modalidadPago: 'parcial',
      cuentaId: 'c-calle',
      metodo: 'efectivo',
      referencia: '',
      montoPagado: '1000',
    },
  },
  {
    id: 'credito',
    etiqueta: '3. A crédito',
    pasoSugerido: 3,
    datos: { ...BASE, modalidadPago: 'credito', referencia: '' },
  },
  {
    id: 'ruta_pagada',
    etiqueta: '4. En ruta ya pagada',
    pasoSugerido: 4,
    datos: {
      ...BASE,
      tipo: 'en_ruta',
      destinoId: 'sede-bodega',
      destinoNombre: 'Bodega',
      cuentaId: 'c-calle',
      metodo: 'efectivo',
      referencia: '',
    },
  },
  {
    id: 'pequeno',
    etiqueta: '5. Régimen pequeño',
    pasoSugerido: 4,
    datos: {
      ...BASE,
      proveedorNombre: 'Abarrotes Don Roberto (Pequeño contribuyente)',
      regimen: 'pequeno',
    },
  },
  {
    id: 'monto_alto',
    etiqueta: '6. Total Q1,234,567.89',
    pasoSugerido: 4,
    datos: {
      ...BASE,
      lineas: [{ id: 'l-max', producto: 'Lote Mayorista Importado', presentacion: 'Tarima', factor: 100, cantidad: 1, costoPresentacion: 1234567.89 }],
    },
  },
  {
    id: 'caja_cerrada',
    etiqueta: '7. Caja cerrada',
    pasoSugerido: 3,
    datos: {
      ...BASE,
      cuentas: CUENTAS_CAJA_CERRADA,
      cuentaId: 'c-caja',
      metodo: 'efectivo',
      referencia: '',
    },
  },
];
