/**
 * PasoDestinoCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso de ubicación y fecha esperada para «Nueva compra»
 *            (Puntos 68.1 y 68.5): cambia título y campos según sea
 *            ingreso inmediato o compra en ruta.
 *
 * POR QUÉ EXISTE: Cuando la compra va en ruta no tiene sentido preguntar
 *            «¿Dónde la guardás?» sino a qué sede va y qué día llega;
 *            además diferencia las descripciones entre tienda y bodega.
 *
 * DEPENDE DE: components/erp/inventario/movimiento/TarjetaOpcion.tsx,
 *             lib/nuevaCompra.ts
 * USADO EN:   app/(erp)/muestra-compras/VistaMuestraCompras.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Calendar, Store, Warehouse } from 'lucide-react';
import { TarjetaOpcion } from '@/components/erp/inventario/movimiento/TarjetaOpcion';
import { descripcionUbicacion, type TipoCompraNueva, type UbicacionCompra } from '@/lib/nuevaCompra';

interface PasoDestinoCompraProps {
  tipo: TipoCompraNueva;
  ubicaciones: readonly UbicacionCompra[];
  destinoId: string;
  llega: string;
  onDestino: (id: string) => void;
  onLlega: (fecha: string) => void;
}

function CampoFecha({ llega, onLlega }: { llega: string; onLlega: (f: string) => void }) {
  return (
    <label className="flex max-w-xs flex-col gap-1.5">
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted">
        <Calendar size={15} aria-hidden /> Fecha estimada de llegada
      </span>
      <input
        type="date"
        value={llega}
        onChange={(e) => onLlega(e.target.value)}
        className="h-12 rounded-tile bg-light px-3.5 text-sm font-medium text-dark ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-primary lg:h-11"
      />
    </label>
  );
}

export function PasoDestinoCompra({ tipo, ubicaciones, destinoId, llega, onDestino, onLlega }: PasoDestinoCompraProps) {
  const enRuta = tipo === 'en_ruta';
  const totalVendibles = ubicaciones.filter((u) => u.vendible).length;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dark">
          {enRuta ? '¿A dónde va y cuándo llega?' : '¿Dónde ingresará la mercadería?'}
        </h2>
        <p className="text-sm font-normal text-muted">
          {enRuta
            ? 'Elegí la sede que recibirá la entrega y la fecha estimada de llegada para darle seguimiento en ruta.'
            : 'Seleccioná el punto donde se sumará la existencia disponible desde hoy.'}
        </p>
      </div>
      <div role="radiogroup" aria-label="Destino de la compra" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {ubicaciones.map((u) => (
          <TarjetaOpcion key={u.id} Icon={u.vendible ? Store : Warehouse} titulo={u.nombre}
            ayuda={descripcionUbicacion(u, totalVendibles)} elegida={destinoId === u.id} onElegir={() => onDestino(u.id)} />
        ))}
      </div>
      {enRuta && <CampoFecha llega={llega} onLlega={onLlega} />}
    </div>
  );
}
