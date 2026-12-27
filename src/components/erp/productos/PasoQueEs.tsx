/**
 * PasoQueEs.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 1 de "Nuevo producto": cómo se vende (4 tarjetas),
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

import { Package, Pill, Scale, Tag, Wrench, type LucideIcon } from 'lucide-react';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import { opcionesUnidad } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import type { Errores, FormaProducto } from '@/lib/productoSchema';
import { AYUDA_TIPO, NOMBRE_TIPO, TIPOS_PRODUCTO, type TipoProducto, type UnitRow } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import type { VistaPreviaProducto as VistaPrevia } from '@/lib/formatoDatos';
import { VistaPreviaProducto } from '../formato/VistaPreviaProducto';
import { SeccionErp } from '../SeccionErp';
import { SelectorCategoria } from '../SelectorCategoria';
import { CamposFarmacia } from './CamposFarmacia';

const ICONO: Record<TipoProducto, LucideIcon> = { presentacion: Package, peso: Scale, medicamento: Pill, servicio: Wrench };

export interface PasoQueEsProps {
  forma: FormaProducto;
  errores: Errores;
  unidades: UnitRow[];
  categorias: Categoria[];
  vista: VistaPrevia;
  onTipo: (tipo: TipoProducto) => void;
  onUnidad: (code: string) => void;
  onCambiar: (campo: 'nombre' | 'marca' | 'categoria' | 'sku' | 'minimo' | 'principioActivo' | 'concentracion' | 'forma' | 'laboratorio' | 'registro', valor: string) => void;
  onMarcar: (campo: 'vence' | 'receta', valor: boolean) => void;
}

function Tipos({ forma, errores, onTipo }: Pick<PasoQueEsProps, 'forma' | 'errores' | 'onTipo'>) {
  return (
    <div role="radiogroup" aria-label="Cómo se vende" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {TIPOS_PRODUCTO.map((t) => {
        const Icon = ICONO[t];
        const activo = forma.tipo === t;
        return (
          <button key={t} type="button" role="radio" aria-checked={activo} onClick={() => onTipo(t)}
            className={cn('flex items-start gap-3 rounded-tile p-3.5 text-left ring-1 transition',
              activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface ring-line hover:ring-dark')}>
            <Icon size={20} strokeWidth={1.9} className="mt-0.5 flex-none" aria-hidden />
            <span>
              <span className="block text-sm font-semibold">{NOMBRE_TIPO[t]}</span>
              <span className={cn('block text-xs font-normal', activo ? 'text-fuerte-ink/70' : 'text-muted')}>{AYUDA_TIPO[t]}</span>
            </span>
          </button>
        );
      })}
      {errores.tipo && <p className="text-xs font-medium text-gold-dark sm:col-span-2">{errores.tipo}</p>}
    </div>
  );
}

export function PasoQueEs(props: PasoQueEsProps) {
  const { forma, errores, onCambiar } = props;
  const campo = (c: 'nombre' | 'marca' | 'sku' | 'minimo') => ({
    value: forma[c], error: errores[c], onChange: (e: { target: { value: string } }) => onCambiar(c, e.target.value),
  });
  return (
    <div className="flex flex-col gap-7">
      <SeccionErp Icon={Package} titulo="¿Cómo se vende?" ayuda="Define la unidad y los datos que se solicitarán después.">
        <Tipos forma={forma} errores={errores} onTipo={props.onTipo} />
      </SeccionErp>
      <SeccionErp Icon={Tag} titulo="Datos del producto" ayuda="Con estos datos se busca al vender y al recibir.">
        <Input label="Nombre" placeholder="Galleta Chiky chocolate" maxLength={120} {...campo('nombre')} />
        <SelectorCategoria modo="campo" vacio="Sin categoría" categorias={props.categorias} value={forma.categoria}
          onChange={(v) => onCambiar('categoria', v)} hint="Opcional. Para buscar y filtrar más rápido." />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Marca (opcional)" placeholder="Pozuelo" {...campo('marca')} />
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
