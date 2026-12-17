/**
 * page.tsx (/productos/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: Ficha única de un producto de la empresa activa: Resumen
 *            (precios, variantes, costo), Movimientos y Lotes en pestañas,
 *            y los botones Ajuste / Merma / Traslado. Inventario también
 *            abre aquí (antes iba al Kardex aparte).
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos (precios: Dueño y
 *            Gerente; catálogo), la ficha, las listas y las categorías
 *            con la pantalla, que solo pinta. Fase 2b de docs/ERP_APP.md.
 *
 * USADO EN:   ruta /productos/<id> (rutaProducto)
 * ---------------------------------------------------------------
 */
'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { AccionesInventario, InventarioFicha } from '@/components/erp/kardex/KardexProducto';
import { FichaProducto } from '@/components/erp/precios/FichaProducto';
import { PestanasFicha, vistaFicha } from '@/components/erp/productos/ficha/PestanasFicha';
import { HojaVariante } from '@/components/erp/productos/variantes/HojaVariante';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { useFichaProducto } from '@/hooks/useFichaProducto';
import { useKardex } from '@/hooks/useKardex';
import { useListasPrecios } from '@/hooks/useListasPrecios';
import { useVarianteProducto } from '@/hooks/useVarianteProducto';
import { EDITAN_CATALOGO } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { agruparLotes } from '@/lib/lotes';
import { tiposPermitidos } from '@/lib/movimientoInventario';
import type { Categoria } from '@/types/categorias';
import type { FichaProducto as Ficha, ListaPrecios } from '@/types/precios';

interface ConFichaProps {
  companyId: string;
  ficha: Ficha;
  carga: ReturnType<typeof useFichaProducto>;
  listas: ListaPrecios[];
  categorias: Categoria[];
  puedePrecios: boolean;
  puedeCatalogo: boolean;
  tipos: ReturnType<typeof tiposPermitidos>;
}

// Aparte: la hoja de variantes necesita la ficha ya cargada.
function ConFicha({ companyId, ficha, carga, listas, categorias, puedePrecios, puedeCatalogo, tipos }: ConFichaProps) {
  const variante = useVarianteProducto(companyId, ficha, puedePrecios, carga.recargar);
  const kardex = useKardex(companyId, ficha.producto.id);
  const vista = vistaFicha(useSearchParams().get('vista'));
  const lotes = agruparLotes(kardex.data.lotes, hoyGT()).length;
  return (
    <>
      <FichaProducto ficha={ficha} listas={listas} categorias={categorias}
        puedeEditarPrecios={puedePrecios} onGuardar={carga.guardarPrecios}
        puedeEditarCatalogo={puedeCatalogo} onCategoria={carga.cambiarCategoria}
        onNuevoCodigo={carga.nuevoCodigo} onQuitarCodigo={carga.sinCodigo}
        onCostoEstimado={puedePrecios ? carga.estimarCosto : null}
        onAgregarVariante={() => variante.abrir('nueva')} onEditarVariante={variante.abrir}
        acciones={<AccionesInventario productoId={ficha.producto.id} tipos={tipos} />}
        pestanas={<PestanasFicha productoId={ficha.producto.id} vista={vista} lotes={lotes} />}
        otraVista={vista === 'resumen' ? null : <InventarioFicha carga={kardex} vista={vista} />} />
      {variante.abierta && <HojaVariante h={variante} producto={ficha.producto} />}
    </>
  );
}

function Ficha() {
  const { id } = useParams<{ id: string }>();
  const { activa, esDueno } = useEmpresaActual();
  const ficha = useFichaProducto(activa?.id ?? null, id);
  const listas = useListasPrecios(activa?.id ?? null);
  const categorias = useCategorias(activa?.id ?? null);
  if (!activa) return null;

  // Solo la primera carga muestra "Cargando…"; al guardar se recarga sin parpadeo.
  if ((ficha.isLoading && !ficha.data) || (listas.isLoading && listas.data.length === 0)) return <EstadoErp tipo="cargando" />;
  const error = ficha.error ?? listas.error;
  if (error) return <EstadoErp tipo="error" titulo="No pudimos cargar el producto" mensaje={error} />;
  if (!ficha.data) {
    return <EstadoErp tipo="sin-empresa" titulo="No encontramos ese producto" mensaje="Puede que sea de otra empresa. Volvé a Productos." />;
  }
  return (
    <ConFicha companyId={activa.id} ficha={ficha.data} carga={ficha} listas={listas.data} categorias={categorias.data}
      puedePrecios={esDueno || activa.roles.includes('gerente')}
      puedeCatalogo={esDueno || activa.roles.some((r) => EDITAN_CATALOGO.includes(r))} tipos={tiposPermitidos(esDueno, activa.roles)} />
  );
}

// useSearchParams (la pestaña) pide Suspense.
export default function FichaProductoPage() {
  return <Suspense fallback={<EstadoErp tipo="cargando" />}><Ficha /></Suspense>;
}
