/**
 * page.tsx (/productos/listas)
 * ---------------------------------------------------------------
 * PROPÓSITO: Listas de precios de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso de precios (Dueño y
 *            Gerente) y las listas con la pantalla, que solo pinta. Los
 *            errores del servidor salen en un aviso. Fase 2b.
 *
 * USADO EN:   ruta /productos/listas (RUTA_LISTAS_PRECIOS)
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { ListasPrecios } from '@/components/erp/precios/ListasPrecios';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useListasPrecios } from '@/hooks/useListasPrecios';

export default function ListasPreciosPage() {
  const { activa, esDueno } = useEmpresaActual();
  const listas = useListasPrecios(activa?.id ?? null);
  const [aviso, setAviso] = useState<string | null>(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  if (!activa) return null;
  if (!esDueno && !activa.roles.some((r) => r === 'gerente' || r === 'permiso:precios.editar')) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no cambia precios" mensaje="Las listas de precios las maneja el Gerente o el Dueño." />;
  }
  if (listas.error) return <EstadoErp tipo="error" titulo="No fue posible cargar las listas" mensaje={listas.error} onReintentar={listas.recargar} />;

  const guardar = async (lista: { id?: string; nombre: string; archivada?: boolean }) => {
    try {
      await listas.guardar(lista);
      setAviso(lista.id ? 'Lista guardada' : 'Lista creada');
      return true;
    } catch (err) {
      setAviso(err instanceof Error ? err.message : 'No se pudo guardar.');
      return false;
    }
  };

  return (
    <>
      <ListasPrecios listas={listas.data} isLoading={listas.isLoading && listas.data.length === 0}
        enviando={listas.enviando} onGuardar={guardar} />
      <AvisoErp texto={aviso} onCerrar={cerrarAviso} />
    </>
  );
}
