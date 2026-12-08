/**
 * page.tsx (/miembros)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Miembros: el Dueño ve y maneja al equipo de la
 *            empresa activa (agregar por correo, quitar o devolver roles).
 *
 * POR QUÉ EXISTE: Une la empresa activa y hooks/useMiembros.ts con
 *            PantallaMiembros. Solo el Dueño entra (la base también lo
 *            exige en 36_miembros.sql).
 *
 * USADO EN:   ruta /miembros (RUTA_MIEMBROS)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaMiembros } from '@/components/erp/miembros/PantallaMiembros';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useMiembros } from '@/hooks/useMiembros';
import { usePersonalPin } from '@/hooks/usePersonalPin';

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
  if (!esDueno && !activa.roles.includes('dueno')) {
    return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-semibold text-gold-ink">Solo el Dueño de la empresa maneja el equipo.</p>;
  }
  return <Miembros key={activa.id} companyId={activa.id} />;
}
