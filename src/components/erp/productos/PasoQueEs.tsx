/**
 * PasoQueEs.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 1 de "Nuevo producto": cómo se vende,
 *            nombre, marca, unidad, SKU, existencia mínima y, si es
 *            medicamento, sus datos sanitarios.
 *
 * POR QUÉ EXISTE: El tipo decide la unidad (peso → libra) y qué se pide
 *            después. Solo pinta: el estado vive en useNuevoProducto.
 *
 * USADO EN:   components/erp/productos/AsistenteProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Package, Tag } from 'lucide-react';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import { useEjemplos } from '@/hooks/useEjemplos';
import { opcionesUnidad } from '@/lib/catalogo';
import type { Errores, FormaProducto } from '@/lib/productoSchema';
import type { TipoProducto, UnitRow } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import type { VistaPreviaProducto as VistaPrevia } from '@/lib/formatoDatos';
import { VistaPreviaProducto } from '../formato/VistaPreviaProducto';
import { SeccionErp } from '../SeccionErp';
import { SelectorCategoria } from '../SelectorCategoria';
import { CamposFarmacia } from './CamposFarmacia';
import { CategoriasSugeridas, type SugerenciasCategoria } from './CategoriasSugeridas';
import { FormasVenta } from './FormasVenta';

export interface PasoQueEsProps {
  forma: FormaProducto;
  errores: Errores;
  unidades: UnitRow[];
  categorias: Categoria[];
  sugeridas: SugerenciasCategoria;
  vista: VistaPrevia;
  onTipo: (tipo: TipoProducto) => void;
  onUnidad: (code: string) => void;
  onCambiar: (campo: 'nombre' | 'marca' | 'categoria' | 'sku' | 'minimo' | 'principioActivo' | 'concentracion' | 'forma' | 'laboratorio' | 'registro', valor: string) => void;
  onMarcar: (campo: 'vence' | 'receta', valor: boolean) => void;
}

export function PasoQueEs(props: PasoQueEsProps) {
  const { forma, errores, onCambiar } = props;
  const ejemplo = useEjemplos(forma.tipo).producto;
  const campo = (c: 'nombre' | 'marca' | 'sku' | 'minimo') => ({
    value: forma[c], error: errores[c], onChange: (e: { target: { value: string } }) => onCambiar(c, e.target.value),
  });
  return (
    <div className="flex flex-col gap-7">
      <SeccionErp Icon={Package} titulo="¿Cómo se vende?" ayuda="Elija la que más se parezca a su producto.">
        <FormasVenta tipo={forma.tipo} error={errores.tipo} onTipo={props.onTipo} />
      </SeccionErp>
      <SeccionErp Icon={Tag} titulo="Datos del producto" ayuda="Con estos datos se busca al vender y al recibir.">
        <Input label="Nombre" placeholder={`Ej. ${ejemplo.nombre}`} maxLength={120} {...campo('nombre')} />
        <SelectorCategoria modo="campo" vacio="Sin categoría" categorias={props.categorias} value={forma.categoria}
          onChange={(v) => onCambiar('categoria', v)} hint="Opcional. Para buscar y filtrar más rápido." />
        {!forma.categoria && <CategoriasSugeridas {...props.sugeridas} />}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Marca (opcional)" placeholder={ejemplo.marca && `Ej. ${ejemplo.marca}`} {...campo('marca')} />
          <CampoSelect label="Unidad base" value={forma.unidad} opciones={opcionesUnidad(props.unidades, forma.tipo)}
            onChange={props.onUnidad} hint="La más pequeña que se cuenta o se pesa." />
          <Input label="Código interno (opcional)" placeholder={props.vista.siguiente ?? 'Se asigna solo'} hint="Si lo deja vacío, se asigna solo." {...campo('sku')} />
          <Input label="Existencia mínima" inputMode="decimal" placeholder="0" hint="Se avisará cuando baje de esta cantidad." {...campo('minimo')} />
        </div>
        <VistaPreviaProducto vista={props.vista} />
        {forma.tipo !== 'medicamento' && forma.tipo !== 'servicio' && (
          <label className="flex items-center gap-3 text-sm font-medium">
            <input type="checkbox" checked={forma.vence} onChange={(e) => props.onMarcar('vence', e.target.checked)} className="h-5 w-5 accent-fuerte" />
            Controla vencimiento (lote y fecha al recibir)
          </label>
        )}
      </SeccionErp>
      {forma.tipo === 'medicamento' && <CamposFarmacia forma={forma} onCambiar={onCambiar} onMarcar={props.onMarcar} />}
    </div>
  );
}
