/**
 * PasoQueEs.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 1 de "Nuevo producto": cómo se vende,
 *            nombre, marca, categoría y, si es medicamento, sus datos
 *            sanitarios. Lo demás queda en «Más opciones».
 *
 * POR QUÉ EXISTE: El tipo decide la unidad (peso → libra) y qué se pide
 *            después. Solo pinta: el estado vive en useNuevoProducto.
 *
 * USADO EN:   components/erp/productos/AsistenteProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Package, Tag } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useEjemplos } from '@/hooks/useEjemplos';
import type { SugerenciasProducto } from '@/hooks/useSugerenciasProducto';
import type { Errores, FormaProducto } from '@/lib/productoSchema';
import type { TipoProducto, UnitRow } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import type { VistaPreviaProducto as VistaPrevia } from '@/lib/formatoDatos';
import { VistaPreviaProducto } from '../formato/VistaPreviaProducto';
import { SeccionErp } from '../SeccionErp';
import { SelectorCategoria } from '../SelectorCategoria';
import { CamposFarmacia } from './CamposFarmacia';
import { FormasVenta } from './FormasVenta';
import { MasOpcionesProducto } from './MasOpcionesProducto';
import { Sugerencias } from './Sugerencias';

export interface PasoQueEsProps {
  forma: FormaProducto;
  errores: Errores;
  unidades: UnitRow[];
  categorias: Categoria[];
  sugeridas: SugerenciasProducto;
  vista: VistaPrevia;
  onTipo: (tipo: TipoProducto) => void;
  onUnidad: (code: string) => void;
  onCambiar: (campo: 'nombre' | 'marca' | 'categoria' | 'sku' | 'minimo' | 'principioActivo' | 'concentracion' | 'forma' | 'laboratorio' | 'registro', valor: string) => void;
  onMarcar: (campo: 'vence' | 'receta', valor: boolean) => void;
}

export function PasoQueEs(props: PasoQueEsProps) {
  const { forma, errores, onCambiar, sugeridas } = props;
  const ejemplo = useEjemplos(forma.tipo).producto;
  return (
    <div className="flex flex-col gap-7">
      <SeccionErp Icon={Package} titulo="¿Cómo se vende?" ayuda="Elija la que más se parezca a su producto.">
        <FormasVenta tipo={forma.tipo} error={errores.tipo} onTipo={props.onTipo} />
      </SeccionErp>
      <SeccionErp Icon={Tag} titulo="Datos del producto" ayuda="Escriba el nombre: la categoría y la marca se sugieren solas.">
        <Input label="Nombre" placeholder={`Ej. ${ejemplo.nombre}`} maxLength={120} value={forma.nombre} error={errores.nombre}
          onChange={(e) => onCambiar('nombre', e.target.value)} />
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <Input label="Marca (opcional)" placeholder={ejemplo.marca && `Ej. ${ejemplo.marca}`} value={forma.marca}
              onChange={(e) => onCambiar('marca', e.target.value)} />
            {!forma.marca && <Sugerencias texto="Habituales:" opciones={sugeridas.marcas} onElegir={(m) => onCambiar('marca', m)} />}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <SelectorCategoria modo="campo" vacio="Sin categoría" categorias={props.categorias} value={forma.categoria}
              onChange={(v) => onCambiar('categoria', v)} />
            {!forma.categoria && <Sugerencias texto="Agregar:" opciones={sugeridas.categorias} enviando={sugeridas.enviando} error={sugeridas.error} onElegir={sugeridas.onCategoria} />}
          </div>
        </div>
        <VistaPreviaProducto vista={props.vista} />
        <MasOpcionesProducto {...props} />
      </SeccionErp>
      {forma.tipo === 'medicamento' && <CamposFarmacia forma={forma} onCambiar={onCambiar} onMarcar={props.onMarcar} />}
    </div>
  );
}
