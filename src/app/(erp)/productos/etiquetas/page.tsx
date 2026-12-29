/**
 * page.tsx (/productos/etiquetas)
 * ---------------------------------------------------------------
 * PROPÓSITO: Impresión de etiquetas con código de barras de la empresa
 *            activa.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso de catálogo, los productos
 *            y la cola (useEtiquetas) con la pantalla, que solo pinta.
 *            Si llega ?producto=<id> (desde la ficha), ese producto
 *            entra solo a la cola. Fase 2b.
 *
 * USADO EN:   ruta /productos/etiquetas (RUTA_ETIQUETAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { Etiquetas } from '@/components/erp/etiquetas/Etiquetas';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { itemDe, useEtiquetas } from '@/hooks/useEtiquetas';
import { useProductos } from '@/hooks/useProductos';
import { EDITAN_CATALOGO } from '@/lib/constants';
import type { Producto } from '@/types/catalogo';
import type { ItemEtiqueta } from '@/types/etiquetas';

const NINGUNA: never[] = [];

function itemsDe(producto: Producto | undefined): ItemEtiqueta[] {
  return producto?.presentaciones.map((p) => itemDe(producto, p)).filter((x): x is ItemEtiqueta => x !== null) ?? [];
}

function PantallaEtiquetas() {
  const { activa, esDueno } = useEmpresaActual();
  const productos = useProductos(activa?.id ?? null, NINGUNA);
  const etiquetas = useEtiquetas(activa?.id ?? null, productos.recargar);
  const productoId = useSearchParams().get('producto');
  const precargado = useRef(false);
  const { agregar } = etiquetas;

  // Una sola vez, cuando ya cargó el catálogo.
  useEffect(() => {
    if (precargado.current || !productoId || productos.data.length === 0) return;
    precargado.current = true;
    agregar(itemsDe(productos.data.find((p) => p.id === productoId)));
  }, [productoId, productos.data, agregar]);

  if (!activa) return null;
  if (!esDueno && !activa.roles.some((r) => EDITAN_CATALOGO.includes(r))) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no imprime etiquetas" mensaje="Solicite al Gerente o al Bodeguero que las imprima." />;
  }
  if (productos.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={productos.error} onReintentar={productos.recargar} />;

  return (
    <>
      <Etiquetas productos={productos.data} isLoading={productos.isLoading && productos.data.length === 0}
        cola={etiquetas.cola} formato={etiquetas.formato} conPrecio={etiquetas.conPrecio} total={etiquetas.total} enviando={etiquetas.enviando}
        onCantidad={etiquetas.cambiarCantidad} onQuitar={etiquetas.quitar} onFormato={etiquetas.setFormato} onConPrecio={etiquetas.setConPrecio}
        onImprimir={() => void etiquetas.imprimir()} onAgregar={agregar} onGenerar={(id) => void etiquetas.generarCodigo(id)} onVaciar={etiquetas.vaciar} />
      <AvisoErp error texto={etiquetas.error} onCerrar={etiquetas.cerrarError} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function EtiquetasPage() {
  return <Suspense><PantallaEtiquetas /></Suspense>;
}
