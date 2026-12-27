/**
 * rubrosPortada.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Datos de los cuatro rubros reales que atiende EVI ERP
 *            (abarrotería, farmacia, granos básicos y calzado) para el
 *            escaparate interactivo oscuro de la portada.
 *
 * POR QUÉ EXISTE: Separa el contenido de ejemplo de la presentación visual
 *            para mantener los componentes pequeños y fáciles de ajustar.
 *
 * DEPENDE DE: nada (datos puros)
 * USADO EN:   components/landing/RubrosShowcase.tsx
 * ---------------------------------------------------------------
 */

export type IdRubro = 'abarroteria' | 'farmacia' | 'granos' | 'calzado';

export interface MetricaRubro {
  etiqueta: string;
  valor: string;
}

export interface RenglonRubro {
  nombre: string;
  presentacion: string;
  precio: string;
  estado: string;
}

export interface RubroPortada {
  id: IdRubro;
  numero: string;
  nombre: string;
  palabraFondo: string;
  resumen: string;
  ventaja: string;
  metricas: [MetricaRubro, MetricaRubro, MetricaRubro];
  renglones: [RenglonRubro, RenglonRubro, RenglonRubro];
}

export const RUBROS_PORTADA: RubroPortada[] = [
  {
    id: 'abarroteria',
    numero: '01',
    nombre: 'Abarrotería',
    palabraFondo: 'ABARROTERÍA',
    resumen: 'Venda por unidad, fardo o caja, controle el fiado de sus clientes y reponga a tiempo.',
    ventaja: 'Cada presentación descuenta la cantidad exacta del inventario.',
    metricas: [
      { etiqueta: 'Ventas de hoy', valor: 'Q3,840.00' },
      { etiqueta: 'Por cobrar', valor: 'Q1,250.00' },
      { etiqueta: 'Por agotarse', valor: '4 u' },
    ],
    renglones: [
      { nombre: 'Aceite vegetal 900 ml', presentacion: 'Caja de 12', precio: 'Q192.00', estado: '8 cajas' },
      { nombre: 'Café molido 250 g', presentacion: 'Unidad', precio: 'Q38.50', estado: '4 u · pedir' },
      { nombre: 'Bebida natural 500 ml', presentacion: 'Fardo de 24', precio: 'Q168.00', estado: '5 fardos' },
    ],
  },
  {
    id: 'farmacia',
    numero: '02',
    nombre: 'Farmacia',
    palabraFondo: 'FARMACIA',
    resumen: 'Controle lotes, fechas de vencimiento y precios por lista con cobro ágil en mostrador.',
    ventaja: 'Identifique qué lote vence primero antes de perder mercadería.',
    metricas: [
      { etiqueta: 'Ventas del día', valor: 'Q5,120.00' },
      { etiqueta: 'Lotes activos', valor: '48 lotes' },
      { etiqueta: 'Próximos a vencer', valor: '3 lotes' },
    ],
    renglones: [
      { nombre: 'Jarabe infantil 120 ml', presentacion: 'Lote A-204', precio: 'Q45.00', estado: 'Vence 03/2027' },
      { nombre: 'Tabletas 500 mg', presentacion: 'Caja de 10', precio: 'Q64.50', estado: '12 cajas' },
      { nombre: 'Suero oral 500 ml', presentacion: 'Unidad', precio: 'Q18.00', estado: '26 u' },
    ],
  },
  {
    id: 'granos',
    numero: '03',
    nombre: 'Granos básicos',
    palabraFondo: 'GRANOS',
    resumen: 'Compre por quintal y venda por libra o arroba con costo real y control de bodega.',
    ventaja: 'Convierta bultos grandes en libras sueltas sin hacer cuentas a mano.',
    metricas: [
      { etiqueta: 'Ventas de hoy', valor: 'Q6,490.00' },
      { etiqueta: 'En bodega', valor: '32 quintales' },
      { etiqueta: 'Margen del mes', valor: '21 %' },
    ],
    renglones: [
      { nombre: 'Frijol negro seleccionado', presentacion: 'Quintal (100 lb)', precio: 'Q540.00', estado: '11 quintales' },
      { nombre: 'Maíz blanco', presentacion: 'Libra', precio: 'Q3.25', estado: '420 lb' },
      { nombre: 'Arroz precocido', presentacion: 'Arroba (25 lb)', precio: 'Q132.00', estado: '9 arrobas' },
    ],
  },
  {
    id: 'calzado',
    numero: '04',
    nombre: 'Calzado',
    palabraFondo: 'CALZADO',
    resumen: 'Organice tallas y colores, arme combos de temporada y consulte lo más vendido.',
    ventaja: 'Cada variante tiene su propio código, existencia y precio.',
    metricas: [
      { etiqueta: 'Ventas del día', valor: 'Q4,260.00' },
      { etiqueta: 'Pares disponibles', valor: '186 pares' },
      { etiqueta: 'Ticket promedio', valor: 'Q355.00' },
    ],
    renglones: [
      { nombre: 'Tenis urbano blanco', presentacion: 'Talla 40 · par', precio: 'Q320.00', estado: '6 pares' },
      { nombre: 'Bota de cuero café', presentacion: 'Talla 42 · par', precio: 'Q485.00', estado: '3 pares' },
      { nombre: 'Sandalia de verano', presentacion: 'Talla 37 · par', precio: 'Q145.00', estado: '14 pares' },
    ],
  },
];
