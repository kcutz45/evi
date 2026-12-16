/**
 * Etiqueta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una etiqueta: nombre, presentación, precio (si se pide),
 *            barras Code 128 y el código en texto debajo.
 *
 * POR QUÉ EXISTE: §4.17 de docs/ERP_ESTUDIO.md. Siempre negro sobre
 *            blanco (también en modo oscuro): es lo que sale en papel.
 *            Medidas en milímetros para que la impresora no la estire.
 *
 * USADO EN:   components/erp/etiquetas/ZonaImpresion.tsx,
 *             components/erp/etiquetas/Etiquetas.tsx (vista previa)
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import type { FormatoEtiqueta, ItemEtiqueta } from '@/types/etiquetas';
import { CodigoBarras } from './CodigoBarras';

const MEDIDA: Record<FormatoEtiqueta, string> = {
  termica: 'h-[25mm] w-[50mm] p-[1.5mm]',
  hoja: 'h-[32mm] w-[64mm] p-[2.5mm]',
};

export function Etiqueta({ item, formato, conPrecio }: { item: ItemEtiqueta; formato: FormatoEtiqueta; conPrecio: boolean }) {
  return (
    <div className={cn('flex flex-col overflow-hidden bg-white text-black', MEDIDA[formato])}>
      <div className="flex items-start justify-between gap-[1mm] leading-tight">
        <p className="line-clamp-2 text-[7pt] font-medium">
          {item.producto} <span className="font-normal">· {item.presentacion}</span>
        </p>
        {conPrecio && item.precio !== null && <p className="tabular whitespace-nowrap flex-none text-[10pt] font-semibold">{formatCurrency(item.precio)}</p>}
      </div>
      <CodigoBarras codigo={item.codigo} className="mt-auto h-[10mm]" />
      <p className="text-center font-mono text-[7pt] leading-none tracking-wider">{item.codigo}</p>
    </div>
  );
}
