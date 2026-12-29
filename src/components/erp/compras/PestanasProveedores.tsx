/**
 * PestanasProveedores.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestañas del celular: lista de proveedores, lo que se debe y pagos realizados.
 *
 * POR QUÉ EXISTE: En el teléfono no se encontraba dónde están los créditos (dueño, 28-dic-2026).
 *
 * DEPENDE DE: PestanasGrupo, gruposNavErp.ts
 * USADO EN:   ListaProveedores, porPagar/PantallaPorPagar, pagos/PantallaPagosHechos
 * ---------------------------------------------------------------
 */
import { PANTALLAS_PROVEEDORES } from '../gruposNavErp';
import { PestanasGrupo } from '../PestanasGrupo';

export function PestanasProveedores() {
  return <PestanasGrupo etiqueta="Secciones de proveedores" pantallas={PANTALLAS_PROVEEDORES} />;
}
