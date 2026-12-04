/**
 * ModuloEnConstruccion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla temporal de un módulo del ERP que todavía no se
 *            construye: dice qué hará y en qué fase llega.
 *
 * POR QUÉ EXISTE: La navegación ya muestra todos los módulos; sin esto,
 *            tocarlos daría un 404. Cada página se reemplaza por la real
 *            en su fase (docs/ERP_APP.md).
 *
 * USADO EN:   app/(erp)/<módulo>/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { EstadoErp } from './EstadoErp';
import { moduloPorRuta } from './navegacionErp';
import { useEmpresaActual } from './ProveedorEmpresa';

export function ModuloEnConstruccion({ ruta }: { ruta: string }) {
  const modulo = moduloPorRuta(ruta);
  const { activa } = useEmpresaActual();
  if (!modulo) return null;
  return (
    <EstadoErp
      tipo="construccion"
      titulo={`${modulo.label} · fase ${modulo.fase}`}
      mensaje={`${modulo.descripcion}. Se construye en la fase ${modulo.fase} y trabajará sobre ${activa?.nombre ?? 'la empresa activa'}.`}
    />
  );
}
