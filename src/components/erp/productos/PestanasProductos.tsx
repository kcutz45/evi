/**
 * PestanasProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestañas entre Productos, Combos, Listas de precios, Categorías y Etiquetas, solo en celular y tablet.
 *
 * POR QUÉ EXISTE: En la computadora ya están en la barra lateral y no se repiten; en el celular el menú queda escondido.
 *
 * DEPENDE DE: gruposNavErp.ts, hooks/useAccesoErp.ts
 * USADO EN:   productos/ListaProductos, combos/PantallaCombos, precios/ListasPrecios, categorias/Categorias, etiquetas/Etiquetas
 * ---------------------------------------------------------------
 */
import { PANTALLAS_PRODUCTOS } from '../gruposNavErp';
import { PestanasGrupo } from '../PestanasGrupo';

export function PestanasProductos() {
  return <PestanasGrupo etiqueta="Secciones de productos" pantallas={PANTALLAS_PRODUCTOS} />;
}
