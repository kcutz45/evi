/**
 * VentanaCambiar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cambiar un producto que ya está en el ticket: su variante, su
 *            presentación y la cantidad, con el total antes de guardar.
 *
 * POR QUÉ EXISTE: Referencia del dueño (video «Coupee», 28-dic-2026): las
 *            opciones en columnas y la elegida en celeste. Sin entradas en
 *            cascada: se sentía trabada. Reemplaza a los botones «Pasar a…», que mostraban las
 *            unidades sueltas en vez de los fardos.
 *
 * DEPENDE DE: lib/cobroPrevisto.ts, components/ui/Hoja.tsx
 * USADO EN:   components/erp/vender/LineaMadre.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { cobroPrevisto } from '@/lib/cobroPrevisto';
import { formatCurrency } from '@/lib/formatCurrency';
import { precioDe, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { Pedido } from '@/lib/ticketMadre';
import { CampoCantidad } from './CampoCantidad';

interface Opcion { id: string; nombre: string; detalle: string }

function BotonOpcion({ o, elegida, onElegir }: { o: Opcion; elegida: boolean; onElegir: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={elegida} onClick={onElegir}
      className={cn('flex min-h-12 w-full items-center gap-2.5 rounded-tile px-3.5 py-2 text-left outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-primary',
        elegida ? 'bg-primary-soft ring-primary' : 'bg-surface ring-line hover:bg-track')}>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-medium text-dark">{o.nombre}</span>
        {o.detalle && <span className="tabular block text-xs text-muted">{o.detalle}</span>}
      </span>
      <Check size={16} className={cn('flex-none text-primary dark:text-dark', !elegida && 'invisible')} aria-hidden />
    </button>
  );
}

function Columna({ titulo, opciones, elegida, onElegir }: { titulo: string; opciones: Opcion[]; elegida: string; onElegir: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label={titulo} className="flex min-w-0 flex-col gap-2">
      <p className="text-xs font-medium text-muted">{titulo}</p>
      <div className="flex max-h-72 flex-col gap-2 overflow-y-auto p-px">
        {opciones.map((o) => <BotonOpcion key={o.id} o={o} elegida={o.id === elegida} onElegir={() => onElegir(o.id)} />)}
      </div>
    </div>
  );
}

const presentacionesDe = (p: ProductoMadre, varianteId: string): Opcion[] => p.presentaciones.map((x) => {
  const precio = precioDe(p, x, varianteId, 1);
  return { id: x.id, nombre: nombrePresentable(x.nombre), detalle: [precio === null ? 'Sin precio' : formatCurrency(precio), x.factor > 1 ? `contiene ${x.factor}` : ''].filter(Boolean).join(' · ') };
});

const variantesDe = (p: ProductoMadre): Opcion[] => p.variantes.map((v) => (
  { id: v.id, nombre: v.nombre, detalle: `Quedan ${Math.max(0, Object.values(v.existencias).reduce((a, n) => a + n, 0))}` }));

// Con el precio bajado a mano, el total es con ese precio.
function previsto(p: ProductoMadre, l: LineaCobro, varianteId: string, pedido: Pedido) {
  const mismo = pedido.presentacionId === l.presentacion.id && pedido.varianteId === varianteId;
  const rebajado = mismo && l.precio !== null && l.precioLista !== null && l.precio < l.precioLista;
  if (rebajado && l.precio !== null) return { total: l.precio * pedido.cantidad, agrupado: null };
  // Al precio del fardo que ya va en el ticket, o aparte: como está en su renglón.
  return cobroPrevisto(p, { ...pedido, trato: l.trato }, l.trato === 'pedido' ? l.precioLista : null);
}

interface VentanaCambiarProps { p: ProductoMadre; linea: LineaCobro; varianteId: string; onGuardar: (pedido: Pedido) => boolean; onCerrar: () => void }

export function VentanaCambiar({ p, linea, varianteId, onGuardar, onCerrar }: VentanaCambiarProps) {
  const [pedido, setPedido] = useState<Pedido>({ varianteId, presentacionId: linea.presentacion.id, cantidad: linea.cantidad });
  const [noAlcanza, setNoAlcanza] = useState(false);
  const poner = (cambio: Partial<Pedido>) => { setNoAlcanza(false); setPedido((x) => ({ ...x, ...cambio })); };
  const conVariantes = p.variantes.length > 1;
  const { total, agrupado } = previsto(p, linea, varianteId, pedido);
  return (
    <Hoja titulo={p.nombre} onCerrar={onCerrar} tamano={conVariantes ? 'medio' : 'normal'} onEnviar={() => { if (onGuardar(pedido)) onCerrar(); else setNoAlcanza(true); }}>
      <div className={cn('grid gap-4', conVariantes && 'sm:grid-cols-2')}>
        {conVariantes && <Columna titulo="Variante" opciones={variantesDe(p)} elegida={pedido.varianteId} onElegir={(id) => poner({ varianteId: id })} />}
        <Columna titulo="Presentación" opciones={presentacionesDe(p, pedido.varianteId)} elegida={pedido.presentacionId} onElegir={(id) => poner({ presentacionId: id })} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <CampoCantidad cantidad={pedido.cantidad} etiqueta={p.nombre} onMenos={() => poner({ cantidad: Math.max(1, pedido.cantidad - 1) })}
          onMas={() => poner({ cantidad: pedido.cantidad + 1 })} onPoner={(cantidad) => poner({ cantidad })} enVivo />
        <p className="tabular text-xl font-semibold tracking-tight text-dark">{total === null ? 'Sin precio' : formatCurrency(total)}</p>
      </div>
      {/* Su lugar queda apartado: si el botón se moviera al escribir, el clic se perdía. */}
      <p className="min-h-4 text-xs text-muted">{agrupado}</p>
      {noAlcanza && <p role="alert" className="text-sm font-medium text-gold-ink">No alcanza la existencia para esa cantidad.</p>}
      <Button type="submit" fullWidth>Guardar cambios</Button>
    </Hoja>
  );
}
