/**
 * ComprasFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: A quién y a cuánto se ha comprado el producto: comparación de proveedores e historial con buscador.
 *
 * POR QUÉ EXISTE: Al negociar con un proveedor el dueño necesita recordar el precio anterior y el de los demás.
 *
 * DEPENDE DE: hooks/useHistorialProducto.ts, lib/historialProducto.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Truck } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { useComprasProducto } from '@/hooks/useHistorialProducto';
import { enPlural } from '@/lib/catalogo';
import { fechaConAnio } from '@/lib/dates';
import { variantesDe } from '@/lib/fichaResumen';
import { formatCurrency } from '@/lib/formatCurrency';
import { coincide, compararProveedores } from '@/lib/historialProducto';
import { nombreBase } from '@/lib/inventario';
import type { ComparacionProveedor, CompraProducto } from '@/types/historialProducto';
import type { FichaProducto } from '@/types/precios';
import { EstadoErp } from '../../EstadoErp';
import { VacioErp } from '../../VacioErp';
import { TARJETA_FICHA } from './estilosFicha';
import { LineaTiempo } from './LineaTiempo';

function Proveedores({ lista, base }: { lista: ComparacionProveedor[]; base: string }) {
  if (lista.length === 0) return null;
  return (
    <section className={TARJETA_FICHA} aria-label="Precio por proveedor">
      <h2 className="font-semibold">Precio por proveedor <span className="text-sm font-normal text-muted">· por {base}</span></h2>
      <ul className="flex flex-col divide-y divide-line">
        {lista.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2 font-semibold">{p.nombre}{p.mejor && <Badge tone="mint">Mejor precio</Badge>}</span>
              <span className="block text-xs text-muted">{p.compras} compra{p.compras === 1 ? '' : 's'} · última {fechaConAnio(p.ultimaFecha)}</span>
            </span>
            <span className="flex-none text-right">
              <span className="tabular block font-semibold">{formatCurrency(p.ultimoCosto)}</span>
              {p.compras > 1 && <span className="tabular block text-xs text-muted">Menor costo {formatCurrency(p.menorCosto)}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface FilaProps { c: CompraProducto; presentacion: string; variante: string | null; base: string }

function Fila({ c, presentacion, variante, base }: FilaProps) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-2.5 text-sm md:grid-cols-[7rem_minmax(0,1.4fr)_minmax(0,1fr)_9rem]">
      <span className="order-2 text-xs text-muted md:order-none md:text-sm">{fechaConAnio(c.fecha)}</span>
      <span className="order-1 min-w-0 md:order-none">
        <span className="block truncate font-semibold">{c.proveedor}</span>
        {c.numero && <span className="hidden text-xs text-muted md:block">{c.numero}</span>}
      </span>
      <span className="order-3 text-xs md:order-none md:text-sm">
        {c.cantidad} {enPlural(c.cantidad, presentacion.toLowerCase())}{variante ? ` · ${variante}` : ''}
      </span>
      <span className="order-4 text-right md:order-none">
        {c.bonificacion ? <Badge tone="mint">Bonificación</Badge> : (
          <>
            <span className="tabular block font-semibold">{formatCurrency(c.costo)}</span>
            {c.costo !== c.costoUnidad && <span className="tabular block text-xs text-muted">{formatCurrency(c.costoUnidad)} por {base}</span>}
          </>
        )}
      </span>
    </li>
  );
}

function Historial({ compras, ficha, base }: { compras: CompraProducto[]; ficha: FichaProducto; base: string }) {
  const [texto, setTexto] = useState('');
  const p = ficha.producto;
  // Una presentación que cambió de contenido ya no está en la ficha.
  const presentacion = (id: string) => p.presentaciones.find((x) => x.id === id)?.nombre ?? 'presentación anterior';
  const variante = (id: string) => (p.sabores.length > 1 ? p.sabores.find((s) => s.id === id)?.nombre ?? null : null);
  const vistas = compras.filter((c) => coincide(`${c.proveedor} ${c.numero ?? ''} ${fechaConAnio(c.fecha)} ${presentacion(c.presentacionId)} ${variante(c.varianteId) ?? ''}`, texto));
  return (
    <section className={TARJETA_FICHA} aria-label="Historial de compras">
      <h2 className="font-semibold">Historial de compras</h2>
      <Input label="Buscar" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Proveedor, número o fecha" />
      {vistas.length === 0 ? <VacioErp compacto mensaje="Ninguna compra coincide con la búsqueda." /> : (
        <ul className="flex flex-col divide-y divide-line">
          {vistas.map((c) => <Fila key={c.id} c={c} base={base} presentacion={presentacion(c.presentacionId)} variante={variante(c.varianteId)} />)}
        </ul>
      )}
    </section>
  );
}

export function ComprasFicha({ companyId, ficha }: { companyId: string; ficha: FichaProducto }) {
  const c = useComprasProducto(companyId, variantesDe(ficha));
  const base = nombreBase(ficha.producto).toLowerCase();
  if (c.error) return <EstadoErp tipo="error" titulo="No fue posible cargar las compras" mensaje={c.error} onReintentar={c.recargar} />;
  if (c.isLoading) return <EstadoErp tipo="cargando" />;
  return (
    <div className="flex flex-col gap-4">
      <LineaTiempo companyId={companyId} ficha={ficha} compras={c.data} base={base} />
      {c.data.length === 0 ? <VacioErp compacto Icon={Truck} mensaje="Este producto no tiene compras." /> : (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
          <Proveedores lista={compararProveedores(c.data)} base={base} />
          <Historial compras={c.data} ficha={ficha} base={base} />
        </div>
      )}
    </div>
  );
}
