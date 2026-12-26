/**
 * page.tsx (/gerentes)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Gerentes: el dueño general controla a los gerentes
 *            de todas sus empresas.
 *
 * POR QUÉ EXISTE: Une hooks/useGerentes.ts con PantallaGerentes. Solo
 *            entra el dueño general (la base también lo exige en
 *            47_gerentes.sql).
 *
 * USADO EN:   ruta /gerentes (RUTA_GERENTES)
 * ---------------------------------------------------------------
 */
'use client';

import { EstadoErp } from '@/components/erp/EstadoErp';
import { PantallaGerentes } from '@/components/erp/gerentes/PantallaGerentes';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useGerentes } from '@/hooks/useGerentes';

function Gerentes() {
  const g = useGerentes();
  return (
    <PantallaGerentes empresas={g.data} isLoading={g.isLoading} error={g.error} enviando={g.enviando}
      onReintentar={g.recargar} onCrear={g.crear} onAcceso={g.cambiarAcceso} onPin={g.cambiarPin} />
  );
}

export default function GerentesPage() {
  const { esDuenoGeneral } = useEmpresaActual();
  if (!esDuenoGeneral) return <EstadoErp tipo="sin-empresa" titulo="Acceso restringido" mensaje="Administre a su equipo desde Miembros." />;
  return <Gerentes />;
}
