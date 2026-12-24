/**
 * page.tsx (/productos/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: Ficha única de un producto de la empresa activa: panel de
 *            cifras y ganancias, precios de todas las listas, variantes,
 *            lotes y movimientos recientes, y Ajuste / Merma / Traslado.
 *            Inventario también abre aquí (antes iba al Kardex aparte).
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos (precios: Dueño y
 *            Gerente; catálogo), la ficha, las listas y las categorías
 *            con la pantalla, que solo pinta. Fase 2b de docs/ERP_APP.md.
 *
 * USADO EN:   ruta /productos/<id> (rutaProducto)
 * ---------------------------------------------------------------
 */
'use client';

import { useParams } from 'next/navigation';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { AccionesInventario, LotesFicha, MovimientosRecientes } from '@/components/erp/kardex/KardexProducto';
import { FichaProducto } from '@/components/erp/precios/FichaProducto';
import { PanelFicha } from '@/components/erp/productos/ficha/PanelFicha';
import { HojaVariante } from '@/components/erp/productos/variantes/HojaVariante';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { useFichaProducto } from '@/hooks/useFichaProducto';
import { useKardex } from '@/hooks/useKardex';
import { useListasPrecios } from '@/hooks/useListasPrecios';
import { useVarianteProducto } from '@/hooks/useVarianteProducto';
import { useVentasProducto } from '@/hooks/useVentasProducto';
import { EDITAN_CATALOGO } from '@/lib/constants';
import { variantesDe } from '@/lib/fichaResumen';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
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
  empresa: EmpresaTicket;
}

// Aparte: la hoja de variantes necesita la ficha ya cargada.
function ConFicha({ companyId, ficha, carga, listas, categorias, puedePrecios, puedeCatalogo, tipos, empresa }: ConFichaProps) {
  const variante = useVarianteProducto(companyId, ficha, puedePrecios, carga.recargar);
  const kardex = useKardex(companyId, ficha.producto.id);
  const ventas = useVentasProducto(companyId, variantesDe(ficha));
  const veCostos = puedePrecios || puedeCatalogo;
  return (
    <>
      <FichaProducto ficha={ficha} listas={listas} categorias={categorias}
        puedeEditarPrecios={puedePrecios} onGuardar={carga.guardarPrecios}
        puedeEditarCatalogo={puedeCatalogo} onCategoria={carga.cambiarCategoria}
        onNuevoCodigo={carga.nuevoCodigo} onQuitarCodigo={carga.sinCodigo}
        onCostoEstimado={puedePrecios ? carga.estimarCosto : null}
        onAgregarVariante={() => variante.abrir('nueva')} onEditarVariante={variante.abrir}
        acciones={<AccionesInventario productoId={ficha.producto.id} tipos={tipos} />}
        panel={veCostos ? <PanelFicha ficha={ficha} ventas={ventas} /> : null}
        movimientos={<MovimientosRecientes carga={kardex} companyId={companyId} empresa={empresa} />}
        lotes={<LotesFicha carga={kardex} />} />
      {variante.abierta && <HojaVariante h={variante} producto={ficha.producto} />}
    </>
  );
}

export default function FichaProductoPage() {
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
      puedeCatalogo={esDueno || activa.roles.some((r) => EDITAN_CATALOGO.includes(r))} tipos={tiposPermitidos(esDueno, activa.roles)}
      empresa={{ nombre: activa.nombre, nit: activa.nit }} />
  );
}
