/**
 * page.tsx (/inventario)
 * ---------------------------------------------------------------
 * PROPÓSITO: Existencias de la empresa activa: cuánto hay, dónde y
 *            cuánto vale.
 *
 * POR QUÉ EXISTE: Une la empresa, sus permisos y useInventario con la
 *            pantalla, que solo pinta. Si llega ?listo=inicial|ajuste|
 *            merma|traslado (después de confirmar) muestra el aviso. Fase 3.
 *
 * USADO EN:   ruta /inventario (RUTA_INVENTARIO)
 * ---------------------------------------------------------------
 */
'use client';

import { lotesPendientes } from '@/lib/lotes';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { DondeVende } from '@/components/erp/inventario/DondeVende';
import { ListaInventario } from '@/components/erp/inventario/ListaInventario';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { useInventario } from '@/hooks/useInventario';
import { useVista } from '@/hooks/useVista';
import { CARGAN_INVENTARIO, CONFIGURAN_UBICACIONES } from '@/lib/constants';
import { tiposPermitidos } from '@/lib/movimientoInventario';

const LISTO: Record<string, string> = {
  inicial: 'Inventario inicial guardado', ajuste: 'Ajuste guardado', merma: 'Merma guardada', traslado: 'Traslado guardado',
};

function Inventario() {
  const { activa, esDueno } = useEmpresaActual();
  const categorias = useCategorias(activa?.id ?? null);
  const parametros = useSearchParams();
  const inventario = useInventario(activa?.id ?? null, categorias.data, parametros.get('bajos') === '1');
  const [agrupar, setAgrupar] = useState(false);
  const { vista, elegir } = useVista('inventario', 'cuadricula');
  const listo = parametros.get('listo');
  const [aviso, setAviso] = useState<string | null>(listo ? LISTO[listo] ?? 'Guardado' : null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  if (!activa) return null;
  const configura = esDueno || activa.roles.some((r) => CONFIGURAN_UBICACIONES.includes(r));
  return (
    <>
      <ListaInventario existencias={inventario.filtradas} ubicaciones={inventario.data.ubicaciones} resumen={inventario.resumen}
        filtro={inventario.filtro} isLoading={inventario.isLoading && inventario.data.productos.length === 0} error={inventario.error}
        puedeCargar={esDueno || activa.roles.some((r) => CARGAN_INVENTARIO.includes(r))} tipos={tiposPermitidos(esDueno, activa.roles)}
        hayProductos={inventario.data.existencias.length > 0} onFiltro={inventario.cambiarFiltro} vista={vista} onVista={elegir}
        categorias={categorias.data} agrupar={agrupar} onAgrupar={setAgrupar} onReintentar={inventario.recargar}
        dondeVende={configura ? <DondeVende ubicaciones={inventario.data.ubicaciones} onCambiar={inventario.cambiarVendible} /> : undefined}
        pendientes={new Set(lotesPendientes(inventario.data).map((l) => l.id)).size} />
      <AvisoErp texto={aviso} onCerrar={cerrarAviso} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function InventarioPage() {
  return <Suspense><Inventario /></Suspense>;
}
