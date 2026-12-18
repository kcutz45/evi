/**
 * PasosPreviosMuestra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Vistas de muestra ligeras para los pasos 2 y 3 (Proveedor,
 *            destino o fecha en ruta, y productos) de /muestra-compra-instante.
 *
 * POR QUÉ EXISTE: Permite recorrer los 5 pasos sin duplicar lógica ni
 *            conectar hooks de Supabase en una muestra visual temporal.
 *
 * DEPENDE DE: components/ui/Input.tsx, lib/compraInstante.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/compraInstante/FlujoCompraInstante.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Store, Truck } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { calcularTotalesInstante, type DatosCompraInstante } from '@/lib/compraInstante';
import { formatCurrency } from '@/lib/formatCurrency';

const SEDES = [
  { id: 'sede-tienda', nombre: 'Tienda', ayuda: 'Se puede vender de inmediato.' },
  { id: 'sede-bodega', nombre: 'Bodega', ayuda: 'Reserva principal de mercadería.' },
];

function SelectorDestino({ datos, onCambiar }: { datos: DatosCompraInstante; onCambiar: (parcial: Partial<DatosCompraInstante>) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {datos.tipo === 'en_sitio' ? '¿Dónde ingresa hoy?' : '¿A dónde llega el pedido?'}
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SEDES.map((s) => {
          const activa = datos.destinoId === s.id;
          const Icon = datos.tipo === 'en_sitio' ? Store : Truck;
          return (
            <button key={s.id} type="button" aria-pressed={activa}
              onClick={() => onCambiar({ destinoId: s.id, destinoNombre: s.nombre })}
              className={cn('flex min-h-11 items-start gap-3 rounded-tile p-3 text-left ring-1',
                activa ? 'bg-primary-soft/60 ring-2 ring-primary' : 'bg-surface ring-line hover:bg-light')}>
              <Icon size={18} className="mt-0.5 text-primary" aria-hidden />
              <span>
                <span className="block text-sm font-semibold text-dark">{s.nombre}</span>
                <span className="block text-xs text-muted">{s.ayuda}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PasoProveedorYDestinoMuestra({
  datos,
  onCambiar,
}: {
  datos: DatosCompraInstante;
  onCambiar: (parcial: Partial<DatosCompraInstante>) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dark">Proveedor y entrega</h2>
        <p className="text-sm text-muted">En el flujo real usa el selector de proveedor y sedes que ya existen.</p>
      </div>
      <div className="flex flex-col gap-2 rounded-tile bg-light/70 p-3.5 ring-1 ring-line">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">Proveedor seleccionado</p>
        <p className="text-base font-semibold text-dark">{datos.proveedorNombre}</p>
        <div className="flex flex-wrap gap-2">
          {(['general', 'pequeno'] as const).map((reg) => (
            <button key={reg} type="button" aria-pressed={datos.regimen === reg} onClick={() => onCambiar({ regimen: reg })}
              className={cn('min-h-11 rounded-tile px-3 text-xs font-medium ring-1 lg:min-h-9',
                datos.regimen === reg ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
              {reg === 'general' ? 'Régimen general (con IVA)' : 'Pequeño contribuyente (sin IVA separado)'}
            </button>
          ))}
        </div>
      </div>
      <SelectorDestino datos={datos} onCambiar={onCambiar} />
      {datos.tipo === 'en_ruta' && (
        <Input type="date" label="Fecha estimada de llegada" value={datos.fechaLlegada}
          onChange={(e) => onCambiar({ fechaLlegada: e.target.value })} />
      )}
    </div>
  );
}

export function PasoProductosMuestra({ datos }: { datos: DatosCompraInstante }) {
  const totales = calcularTotalesInstante(datos);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dark">Productos comprados</h2>
        <p className="text-sm text-muted">Aquí va el paso de búsqueda y costos unitarios existente en Nueva compra.</p>
      </div>
      <ul className="divide-y divide-line rounded-tile bg-light/60 ring-1 ring-line">
        {datos.lineas.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-sm">
            <div>
              <p className="font-semibold text-dark">{l.producto}</p>
              <p className="tabular text-xs text-muted">
                {l.cantidad.toLocaleString('en-US')} {l.presentacion} (×{l.factor} u) · {formatCurrency(l.costoPresentacion)} c/u
              </p>
            </div>
            <p className="tabular font-semibold text-dark">{formatCurrency(l.cantidad * l.costoPresentacion)}</p>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between rounded-tile bg-surface px-4 py-3 ring-1 ring-line">
        <span className="text-sm font-medium text-muted">Total de la compra</span>
        <span className="tabular text-lg font-bold text-dark">{formatCurrency(totales.total)}</span>
      </div>
    </div>
  );
}
