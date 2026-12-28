/**
 * SugerenciasCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Suele llevar»: productos frecuentes del cliente que faltan en esta
 *            venta, con un toque para agregarlos.
 *
 * POR QUÉ EXISTE: El dueño (28-dic-2026) lo prefirió a «más vendidos»: ayuda a vender lo
 *            que a ese cliente se le olvida.
 *
 * DEPENDE DE: hooks/useSugerenciasCliente.ts, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/PanelTotal.tsx (desde PantallaVender.tsx)
 * ---------------------------------------------------------------
 */
'use client';

import { Plus } from 'lucide-react';
import { useSugerenciasCliente } from '@/hooks/useSugerenciasCliente';
import { nombrePresentable } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import { precioDe } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { Sugerencia } from '@/services/erp/sugerenciaClienteService';
import type { ClienteVenta } from '@/types/ventas';

interface SugerenciasClienteProps {
  companyId: string;
  cliente: ClienteVenta;
  enTicket: string[];
  onAgregar: (p: ProductoMadre, presentacionId: string) => void;
}

function Renglon({ s, onAgregar }: { s: Sugerencia; onAgregar: SugerenciasClienteProps['onAgregar'] }) {
  // Si esa presentación ya no se vende, la primera que haya.
  const pres = s.producto.presentaciones.find((x) => x.id === s.presentacionId) ?? s.producto.presentaciones[0];
  if (!pres) return null;
  const precio = precioDe(s.producto, pres, null, 1);
  return (
    <li>
      <button type="button" tabIndex={-1} onClick={() => onAgregar(s.producto, pres.id)} aria-label={`Agregar ${s.producto.nombre}, ${nombrePresentable(pres.nombre)}`}
        className="group flex w-full items-center gap-3 rounded-tile px-2 py-2 text-left transition-colors hover:bg-light">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-dark">{s.producto.nombre}</span>
          <span className="tabular block truncate text-xs text-muted">{nombrePresentable(pres.nombre)}{precio === null ? '' : ` · ${formatCurrency(precio)}`} · en {s.veces} de {s.de} compras</span>
        </span>
        <Plus size={18} className="flex-none text-primary dark:text-dark" aria-hidden />
      </button>
    </li>
  );
}

export function SugerenciasCliente({ companyId, cliente, enTicket, onAgregar }: SugerenciasClienteProps) {
  const { lista, isLoading, error } = useSugerenciasCliente(companyId, cliente.id, cliente.listaPrecioId, enTicket);
  if (isLoading || error || lista.length === 0) return error ? <p className="text-xs text-muted">{error}</p> : null;
  return (
    <section aria-label="Suele llevar" className="flex min-h-0 flex-col gap-1">
      <h2 className="px-2 text-sm font-semibold text-dark">Suele llevar</h2>
      <ul className="flex min-h-0 flex-col overflow-y-auto">{lista.map((s) => <Renglon key={s.productoId} s={s} onAgregar={onAgregar} />)}</ul>
    </section>
  );
}
