/**
 * VentanaCambiar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cambiar un producto que ya está en el ticket: su variante, su
 *            presentación y la cantidad, con el total antes de guardar.
 *
 * POR QUÉ EXISTE: Referencia del dueño (video «Coupee», 28-dic-2026): las
 *            opciones en columnas que entran una tras otra y la elegida en
 *            celeste. Reemplaza a los botones «Pasar a…», que mostraban las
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
import { enCascada } from '../movimiento';
import { CampoCantidad } from './CampoCantidad';

interface Opcion { id: string; nombre: string; detalle: string }

function BotonOpcion({ o, elegida, onElegir }: { o: Opcion; elegida: boolean; onElegir: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={elegida} onClick={onElegir}
      className={cn('flex min-h-12 w-full items-center gap-2.5 rounded-tile px-3.5 py-2 text-left outline-none ring-1 transition duration-200 focus-visible:ring-2 focus-visible:ring-primary motion-safe:active:scale-[0.98]',
        elegida ? 'bg-primary-soft ring-primary' : 'bg-surface ring-line hover:bg-track')}>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-medium text-dark">{o.nombre}</span>
        {o.detalle && <span className="tabular block text-xs text-muted">{o.detalle}</span>}
      </span>
      <Check size={16} className={cn('flex-none text-primary transition duration-200 dark:text-dark', elegida ? 'scale-100 opacity-100' : 'scale-50 opacity-0')} aria-hidden />
    </button>
  );
}

function Columna({ titulo, opciones, elegida, orden, onElegir }: { titulo: string; opciones: Opcion[]; elegida: string; orden: number; onElegir: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label={titulo} className={cn('flex min-w-0 flex-col gap-2', enCascada(orden))}>
      <p className="text-xs font-medium text-muted">{titulo}</p>
      <div className="flex max-h-72 flex-col gap-2 overflow-y-auto p-px">
        {opciones.map((o) => <BotonOpcion key={o.id} o={o} elegida={o.id === elegida} onElegir={() => onElegir(o.id)} />)}
      </div>
    </div>
  );
}

const presentacionesDe = (p: ProductoMadre, varianteId: string): Opcion[] => p.presentaciones.map((x) => {
  const precio = precioDe(p, x, varianteId, 1);
  return { id: x.id, nombre: nombrePresentable(x.nombre), detalle: [precio === null ? 'Sin precio' : formatCurrency(precio), x.factor > 1 ? `trae ${x.factor}` : ''].filter(Boolean).join(' · ') };
});

const variantesDe = (p: ProductoMadre): Opcion[] => p.variantes.map((v) => (
  { id: v.id, nombre: v.nombre, detalle: `Quedan ${Math.max(0, Object.values(v.existencias).reduce((a, n) => a + n, 0))}` }));

interface VentanaCambiarProps { p: ProductoMadre; linea: LineaCobro; varianteId: string; onGuardar: (pedido: Pedido) => boolean; onCerrar: () => void }

export function VentanaCambiar({ p, linea, varianteId, onGuardar, onCerrar }: VentanaCambiarProps) {
  const [pedido, setPedido] = useState<Pedido>({ varianteId, presentacionId: linea.presentacion.id, cantidad: linea.cantidad });
  const [noAlcanza, setNoAlcanza] = useState(false);
  const poner = (cambio: Partial<Pedido>) => { setNoAlcanza(false); setPedido((x) => ({ ...x, ...cambio })); };
  const conVariantes = p.variantes.length > 1;
  const { total, agrupado } = cobroPrevisto(p, pedido);
  return (
    <Hoja titulo={p.nombre} onCerrar={onCerrar} tamano={conVariantes ? 'medio' : 'normal'} onEnviar={() => { if (onGuardar(pedido)) onCerrar(); else setNoAlcanza(true); }}>
      <div className={cn('grid gap-4', conVariantes && 'sm:grid-cols-2')}>
        {conVariantes && <Columna titulo="Variante" opciones={variantesDe(p)} elegida={pedido.varianteId} orden={1} onElegir={(id) => poner({ varianteId: id })} />}
        <Columna titulo="Presentación" opciones={presentacionesDe(p, pedido.varianteId)} elegida={pedido.presentacionId} orden={2} onElegir={(id) => poner({ presentacionId: id })} />
      </div>
      <div className={cn('flex items-center justify-between gap-3', enCascada(3))}>
        <CampoCantidad cantidad={pedido.cantidad} etiqueta={p.nombre} onMenos={() => poner({ cantidad: Math.max(1, pedido.cantidad - 1) })}
          onMas={() => poner({ cantidad: pedido.cantidad + 1 })} onPoner={(cantidad) => poner({ cantidad })} />
        <p className="tabular text-xl font-semibold tracking-tight text-dark">{total === null ? 'Sin precio' : formatCurrency(total)}</p>
      </div>
      {agrupado && <p className="text-xs text-muted">{agrupado}</p>}
      {noAlcanza && <p role="alert" className="text-sm font-medium text-gold-ink">No alcanza la existencia para esa cantidad.</p>}
      <Button type="submit" fullWidth className={enCascada(4)}>Guardar cambios</Button>
    </Hoja>
  );
}
