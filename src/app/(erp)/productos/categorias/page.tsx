/**
 * page.tsx (/productos/categorias)
 * ---------------------------------------------------------------
 * PROPÓSITO: Categorías del catálogo de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso de catálogo y las
 *            categorías con la pantalla, que solo pinta. Los errores del
 *            servidor salen en un aviso. Fase 2b.
 *
 * USADO EN:   ruta /productos/categorias (RUTA_CATEGORIAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { Categorias } from '@/components/erp/categorias/Categorias';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { useVista } from '@/hooks/useVista';
import { sugeridasFaltantes } from '@/lib/categorias';
import { EDITAN_CATALOGO } from '@/lib/constants';
import type { CambioCategoria } from '@/types/categorias';
import { NOMBRE_RUBRO } from '@/types/erp';

export default function CategoriasPage() {
  const { activa, esDueno } = useEmpresaActual();
  const categorias = useCategorias(activa?.id ?? null);
  const { vista, elegir } = useVista('categorias', 'cuadricula');
  const [aviso, setAviso] = useState<string | null>(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  if (!activa) return null;
  if (!esDueno && !activa.roles.some((r) => EDITAN_CATALOGO.includes(r))) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no maneja categorías" mensaje="Solicite al Gerente o al Bodeguero que las ordene." />;
  }
  if (categorias.error) return <EstadoErp tipo="error" titulo="No fue posible cargar las categorías" mensaje={categorias.error} onReintentar={categorias.recargar} />;

  const guardar = async (cambio: CambioCategoria) => {
    try {
      await categorias.guardar(cambio);
      setAviso(cambio.id ? 'Categoría guardada' : 'Categoría creada');
      return true;
    } catch (err) {
      setAviso(err instanceof Error ? err.message : 'No se pudo guardar.');
      return false;
    }
  };
  const sugeridas = sugeridasFaltantes(activa.rubro, categorias.data);

  return (
    <>
      <Categorias categorias={categorias.data} sugeridas={sugeridas} giro={NOMBRE_RUBRO[activa.rubro]}
        isLoading={categorias.isLoading && categorias.data.length === 0} enviando={categorias.enviando} vista={vista} onVista={elegir} onGuardar={guardar}
        onSugeridas={(nombres) => void categorias.crearVarias(nombres).then(() => setAviso('Categorías agregadas'))} />
      <AvisoErp texto={aviso} onCerrar={cerrarAviso} />
    </>
  );
}
