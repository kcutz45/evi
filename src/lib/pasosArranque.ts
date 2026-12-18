/**
 * pasosArranque.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Catálogo estático de los pasos iniciales recomendados para
 *            una empresa nueva en EVI (Idea 5 de Alegra, Punto 64).
 *
 * POR QUÉ EXISTE: Separa los textos, orden y rutas reales del diseño de
 *            PasosArranque.tsx para que la lógica de avance (qué está
 *            hecho en Supabase y el filtro por rol) se conecte después
 *            sin tocar los componentes visuales.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   pendiente de conectar en components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import {
  RUTA_CAJA,
  RUTA_INVENTARIO_INICIAL,
  RUTA_MIEMBROS,
  RUTA_PRODUCTO_NUEVO,
  RUTA_VENDER,
} from '@/lib/routes';

export interface PasoArranqueBase {
  id: string;
  titulo: string;
  texto: string;
  href: string;
  accion: string;
}

export interface PasoArranque extends PasoArranqueBase {
  hecho: boolean;
}

// Nota para conectar luego: el paso «equipo» (/miembros) solo lo verá el Dueño.
export const PASOS_ARRANQUE: readonly PasoArranqueBase[] = [
  {
    id: 'productos',
    titulo: 'Creá tus productos',
    texto: 'Agregá los artículos que vendés con sus presentaciones, códigos y precios.',
    href: RUTA_PRODUCTO_NUEVO,
    accion: 'Crear producto',
  },
  {
    id: 'inventario',
    titulo: 'Cargá el inventario inicial',
    texto: 'Registrá cuántas unidades tenés y su costo para arrancar con existencias al día.',
    href: RUTA_INVENTARIO_INICIAL,
    accion: 'Cargar inventario',
  },
  {
    id: 'caja',
    titulo: 'Abrí la caja',
    texto: 'Iniciá tu primer turno con el efectivo inicial para poder cobrar y registrar ventas.',
    href: RUTA_CAJA,
    accion: 'Abrir caja',
  },
  {
    id: 'equipo',
    titulo: 'Agregá a tu equipo',
    texto: 'Sumá a tus cajeros, vendedores o bodegueros, cada uno con su rol.',
    href: RUTA_MIEMBROS,
    accion: 'Agregar equipo',
  },
  {
    id: 'venta',
    titulo: 'Hacé tu primera venta',
    texto: 'Escaneá o buscá un producto, agregalo al ticket y cobralo.',
    href: RUTA_VENDER,
    accion: 'Ir a vender',
  },
];
