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
import { Suspense, useState } from 'react';
import { PantallaClientes } from '@/components/erp/clientes/PantallaClientes';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAbrirNuevoDesdeUrl } from '@/hooks/useAbrirNuevoDesdeUrl';
import { useClientes } from '@/hooks/useClientes';
import { useFotosClientes } from '@/hooks/useFotosClientes';
import { useTipoPrecio } from '@/hooks/useTipoPrecio';
import { EDITAN_PRECIOS } from '@/lib/constants';
import { rutaCliente } from '@/lib/routes';
import type { FiltroClientes } from '@/lib/listaClientes';
import type { FormaCliente } from '@/types/clientes';

function Clientes({ companyId, puedePrecios }: { companyId: string; puedePrecios: boolean }) {
  const c = useClientes(companyId);
  const tipo = useTipoPrecio(companyId, null, puedePrecios);
  const fotos = useFotosClientes(companyId, c.data.map((x) => x.id));
  const router = useRouter();
  const [creando, setCreando] = useState(false);
  const [filtro, setFiltro] = useState<FiltroClientes>('todos');
  // ?nuevo=1 (desde el «+» o el buscador): abre la hoja de cliente nuevo.
  useAbrirNuevoDesdeUrl(() => setCreando(true));
  // Al crear, se abre su cuenta para seguir (ponerle fiado, abonar).
  const crear = async (f: FormaCliente): Promise<string | null> => {
    const r = await c.crear(f);
    if (!r.ok) return r.error;
    router.push(rutaCliente(r.id));
    return null;
  };
  return (
    <PantallaClientes clientes={c.data} isLoading={c.isLoading} error={c.error} texto={c.texto} buscando={c.buscando}
      guardando={c.guardando} tipoPrecio={tipo} fotos={fotos} onBuscar={c.buscar} onReintentar={c.recargar} onCrear={crear}
      creando={creando} onCreando={setCreando} filtro={filtro} onFiltro={setFiltro} />
  );
}

export default function ClientesPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  // useSearchParams pide un límite de Suspense en Next 14.
  return <Suspense><Clientes key={activa.id} companyId={activa.id}
    puedePrecios={esDueno || activa.roles.some((r) => EDITAN_PRECIOS.includes(r))} /></Suspense>;
}
