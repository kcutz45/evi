/**
 * page.tsx (/clientes)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Clientes del ERP: lista con lo que debe cada uno y
 *            alta de clientes con o sin NIT (Fase 5, fiado).
 *
 * POR QUÉ EXISTE: Une la empresa activa y hooks/useClientes.ts con
 *            PantallaClientes. La base decide quién entra
 *            (cobro.registrar o Dueño, 38_fiado_clientes.sql).
 *
 * USADO EN:   ruta /clientes (RUTA_CLIENTES)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { PantallaClientes } from '@/components/erp/clientes/PantallaClientes';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useClientes } from '@/hooks/useClientes';
import { rutaCliente } from '@/lib/routes';
import type { FormaCliente } from '@/types/clientes';

function Clientes({ companyId }: { companyId: string }) {
  const c = useClientes(companyId);
  const router = useRouter();
  // Al crear, se abre su cuenta para seguir (ponerle fiado, abonar).
  const crear = async (f: FormaCliente): Promise<string | null> => {
    const r = await c.crear(f);
    if (!r.ok) return r.error;
    router.push(rutaCliente(r.id));
    return null;
  };
  return (
    <PantallaClientes clientes={c.data} isLoading={c.isLoading} error={c.error} texto={c.texto} buscando={c.buscando}
      guardando={c.guardando} onBuscar={c.buscar} onReintentar={c.recargar} onCrear={crear} />
  );
}

export default function ClientesPage() {
  const { activa } = useEmpresaActual();
  if (!activa) return null;
  return <Clientes key={activa.id} companyId={activa.id} />;
}
