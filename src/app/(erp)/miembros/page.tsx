/**
 * page.tsx (/miembros)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Miembros: el Dueño o el Gerente ve y maneja al equipo de la
 *            empresa activa (agregar por correo, quitar o devolver roles).
 *
 * POR QUÉ EXISTE: Une la empresa activa y hooks/useMiembros.ts con
 *            PantallaMiembros. Entran el Dueño y el Gerente; a quién puede
 *            manejar cada uno lo decide la base (47_gerentes.sql).
 *
 * USADO EN:   ruta /miembros (RUTA_MIEMBROS)
 * ---------------------------------------------------------------
 */
'use client';

import { EstadoErp } from '@/components/erp/EstadoErp';
import { PantallaMiembros } from '@/components/erp/miembros/PantallaMiembros';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useMiembros } from '@/hooks/useMiembros';
import { usePersonalPin } from '@/hooks/usePersonalPin';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_MIEMBROS } from '@/lib/routes';

function Miembros({ companyId }: { companyId: string }) {
  const m = useMiembros(companyId);
  const p = usePersonalPin(companyId, m.recargar);
  const personal = { enviando: p.enviandoPersonal, agregar: p.agregarPersonal, cambiarPin: p.cambiarPin, cambiarPermiso: p.cambiarPermiso };
  return (
    <PantallaMiembros equipo={m.data} isLoading={m.isLoading} error={m.error} enviando={m.enviando}
      onReintentar={m.recargar} onAgregar={m.agregar} onCambiar={m.cambiarActivo} personal={personal} />
  );
}

export default function MiembrosPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!puedeEntrar(RUTA_MIEMBROS, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="El equipo lo manejan el Dueño y el Gerente" mensaje="Si necesita agregar a alguien, solicítelo a su Gerente." />;
  }
  return <Miembros key={activa.id} companyId={activa.id} />;
}
