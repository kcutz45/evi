/**
 * PasoProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso "Productos": buscar o escanear, y por cada uno cuánto
 *            sale, entra o se contó. En ajustes se elige si se escribe
 *            lo contado o la diferencia.
 *
 * POR QUÉ EXISTE: Para sacar solo salen los productos que hay en ese
 *            lugar; así no se busca algo que no se puede mover.
 *
 * USADO EN:   components/erp/inventario/movimiento/AsistenteMovimiento.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { FormaMovimiento } from '@/hooks/useMovimientoInventario';
import { cn } from '@/lib/cn';
import { llevaExistencia } from '@/lib/inventario';
import { hayDeSabor, varianteDe } from '@/lib/sabores';
import type { DatosInventario, LineaMovimiento, ModoAjuste } from '@/types/inventario';
import { BuscadorProducto } from '../BuscadorProducto';
import { FilaMovimiento } from './FilaMovimiento';

interface PasoProductosProps {
  forma: FormaMovimiento;
  datos: DatosInventario;
}

const MODOS: [ModoAjuste, string, string][] = [
  ['conteo', 'Escribo lo que conté', 'EVI calcula si sobra o falta.'],
  ['diferencia', 'Escribo cuánto sobra o falta', 'Si ya sabés la diferencia.'],
];

function Modo({ forma }: { forma: FormaMovimiento }) {
  return (
    <div role="radiogroup" aria-label="Cómo ajustar" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {MODOS.map(([valor, titulo, ayuda]) => (
        <button key={valor} type="button" role="radio" aria-checked={forma.modo === valor} onClick={() => forma.elegirModo(valor)}
          className={cn('rounded-tile p-3 text-left ring-1', forma.modo === valor ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface ring-line hover:ring-dark')}>
          <span className="block text-sm font-semibold">{titulo}</span>
          <span className={cn('block text-xs font-normal', forma.modo === valor ? 'text-fuerte-ink/80' : 'text-muted')}>{ayuda}</span>
        </button>
      ))}
    </div>
  );
}

// Para sacar, solo los que tienen algo en el origen; un ajuste puede
// meter cualquiera (sobrante de algo que EVI daba en cero).
function buscables(datos: DatosInventario, forma: FormaMovimiento) {
  const hay = new Set(datos.existencias.filter((e) => (e.porUbicacion[forma.origen] ?? 0) > 0).map((e) => e.producto.id));
  return datos.productos.filter((p) => llevaExistencia(p) && (forma.tipo === 'ajuste' || hay.has(p.id)));
}

function Lineas({ forma, datos }: PasoProductosProps) {
  const porId = new Map(datos.productos.map((p) => [p.id, p]));
  const nombreOrigen = datos.ubicaciones.find((u) => u.id === forma.origen)?.nombre ?? '';
  const efectiva = new Map(forma.efectivas.map((l) => [l.clave, l]));
  const fila = (l: LineaMovimiento) => {
    const producto = porId.get(l.productoId);
    if (!producto) return null;
    const hay = hayDeSabor(datos.existencias.find((e) => e.producto.id === producto.id), l.varianteId, forma.origen);
    const lotes = datos.lotes.filter((x) => x.variantId === varianteDe(producto, l.varianteId) && x.ubicacionId === forma.origen);
    return (
      <FilaMovimiento key={l.clave} tipo={forma.tipo} linea={l} efectiva={efectiva.get(l.clave) ?? l} conteo={forma.tipo === 'ajuste' && forma.modo === 'conteo'}
        producto={producto} hay={hay} nombreOrigen={nombreOrigen} lotes={lotes} falta={forma.marcar ? forma.faltas.get(l.clave) ?? null : null}
        onCambiar={(c) => forma.cambiar(l.clave, c)} onQuitar={() => forma.quitar(l.clave)} />
    );
  };
  return <ul className="flex flex-col gap-2">{forma.lineas.map(fila)}</ul>;
}

export function PasoProductos({ forma, datos }: PasoProductosProps) {
  const vacio = forma.tipo === 'ajuste' ? 'Buscá el producto que contaste.' : 'Solo salen los productos que hay en este lugar.';
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Productos</h2>
        <p className="text-sm font-normal text-muted">Buscá o escaneá. Podés agregar varios en el mismo documento.</p>
      </div>
      {forma.tipo === 'ajuste' && <Modo forma={forma} />}
      <BuscadorProducto productos={buscables(datos, forma)} onElegir={forma.agregar} />
      {forma.lineas.length === 0
        ? <p className="rounded-card bg-light px-6 py-10 text-center text-sm font-medium text-muted">{vacio}</p>
        : <Lineas forma={forma} datos={datos} />}
    </section>
  );
}
