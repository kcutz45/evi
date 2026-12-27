/**
 * DatosTecnicos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ficha técnica del producto: qué es, cómo se cuenta, por qué
 *            presentaciones se vende y, si es medicamento, sus datos sanitarios.
 *
 * POR QUÉ EXISTE: Al consultar basta leerlo; lo que se cambia aparece al
 *            presionar «Editar» (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/inventario.ts, ./estilosFicha.ts
 * USADO EN:   components/erp/productos/ficha/ResumenFicha.tsx
 * ---------------------------------------------------------------
 */
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { enPresentaciones, llevaExistencia, nombreBase } from '@/lib/inventario';
import { NOMBRE_TIPO } from '@/types/catalogo';
import type { FichaProducto } from '@/types/precios';
import { TARJETA_FICHA } from './estilosFicha';

const SIN_DATO = 'Sin registrar';

function datosDe({ producto: p, sanitarios: s }: FichaProducto, categoria: string | null): [string, string | null][] {
  const seVende = p.presentaciones.filter((x) => x.vendible).map((x) => nombrePresentable(x.nombre)).join(', ');
  const base: [string, string | null][] = [
    ['Tipo', NOMBRE_TIPO[p.tipo]], ['Marca', p.marca], ['Categoría', categoria], ['Código interno', p.sku],
    ['Se vende por', seVende || 'No disponible'], ['Se cuenta en', nombreBase(p)],
  ];
  if (llevaExistencia(p)) {
    base.push(['Existencia mínima', p.minimo > 0 ? enPresentaciones(p.minimo, p) : null], ['Lote y vencimiento', p.vence ? 'Sí' : 'No']);
  }
  if (p.tipo !== 'medicamento') return base;
  return [...base, ['Concentración', s.concentracion], ['Forma', s.forma], ['Laboratorio', s.laboratorio],
    ['Registro sanitario', s.registro], ['Condición de venta', p.receta ? 'Con receta' : 'Venta libre']];
}

export function DatosTecnicos({ ficha, categoria }: { ficha: FichaProducto; categoria: string | null }) {
  return (
    <section className={TARJETA_FICHA} aria-label="Ficha técnica">
      <h2 className="font-semibold">Ficha técnica</h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5">
        {datosDe(ficha, categoria).map(([texto, valor]) => (
          <div key={texto} className="min-w-0">
            <dt className="text-xs text-muted">{texto}</dt>
            <dd className={cn('break-words text-sm font-medium', valor ? 'text-dark' : 'text-muted')}>{valor ?? SIN_DATO}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
