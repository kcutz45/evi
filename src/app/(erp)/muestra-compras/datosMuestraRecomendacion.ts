/**
 * datosMuestraRecomendacion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Datos ficticios de Recomendación de compras (1 y 40
 *            productos, nombres de ~60 letras y montos Q1,234,567.89).
 *
 * POR QUÉ EXISTE: Punto 70 de docs/ANTIGRAVITY_TAREAS.md. Sin tocar
 *            Supabase.
 *
 * DEPENDE DE: lib/recomendacionCompras.ts
 * USADO EN:   app/(erp)/muestra-compras/VistaMuestraCompras.tsx
 * ---------------------------------------------------------------
 */
// TEMPORAL: la borra Claude al revisar la duodécima ronda

import type { ProductoRecomendado, UrgenciaRecomendacion } from '@/lib/recomendacionCompras';

const PROVEEDORES = [
  { id: 'prov-a', nombre: 'Distribuidora Alimentos del Sur S.A.' },
  { id: 'prov-b', nombre: 'Embotelladora Central Metropolitana S.A.' },
  { id: null, nombre: null },
];

function urgenciaDe(i: number): UrgenciaRecomendacion {
  if (i % 3 === 0) return 'agotado';
  if (i % 3 === 1) return 'pocos_dias';
  return 'bajo_minimo';
}

function motivoDe(u: UrgenciaRecomendacion, ventas: number, dias: number | null): string {
  if (u === 'agotado') return `Se agotó hace 3 días y se venden unas ${Math.max(1, Math.round(ventas / 4))} por semana.`;
  if (u === 'pocos_dias') return `Quedan unidades para unos ${dias ?? 4} días al ritmo actual de ${ventas} en 30 días.`;
  return 'Está por debajo del mínimo configurado; conviene incluirlo en el próximo pedido.';
}

export const RECOMENDADOS_40: ProductoRecomendado[] = Array.from({ length: 40 }, (_, i) => {
  const urgencia = urgenciaDe(i);
  const prov = PROVEEDORES[i % PROVEEDORES.length] ?? { id: null, nombre: null };
  const tienda = urgencia === 'agotado' ? 0 : urgencia === 'pocos_dias' ? 6 : 18;
  const bodega = urgencia === 'agotado' ? 0 : urgencia === 'pocos_dias' ? 10 : 22;
  const ventas = 45 + (i % 6) * 20;
  const dias = urgencia === 'agotado' ? 0 : urgencia === 'pocos_dias' ? 4 : 11;
  return {
    productoId: `rec-${i + 1}`,
    nombre: `Producto abarrotería de rotación alta presentación familiar número ${String(i + 1).padStart(2, '0')}`,
    unidadBase: i % 2 === 0 ? 'bolsas' : 'botellas',
    urgencia,
    existenciaTotal: tienda + bodega,
    existenciaPorLugar: [
      { ubicacion: 'Tienda', cantidad: tienda },
      { ubicacion: 'Bodega', cantidad: bodega },
    ],
    minimo: 60,
    enRuta: i % 4 === 1 ? 24 : 0,
    ventas30Dias: ventas,
    diasRestantes: dias,
    presentacionSugerida: i % 2 === 0 ? 'Fardo 24' : 'Caja 12',
    factorPresentacion: i % 2 === 0 ? 24 : 12,
    cantidadSugerida: i === 0 ? 10 : 3 + (i % 4),
    ultimoCostoPresentacion: i === 0 ? 123456.78 : 85.5 + i * 2,
    ultimoProveedorId: prov.id,
    ultimoProveedorNombre: prov.nombre,
    fechaUltimaCompra: prov.id ? '2026-12-03' : null,
    motivo: motivoDe(urgencia, ventas, dias),
  };
});
