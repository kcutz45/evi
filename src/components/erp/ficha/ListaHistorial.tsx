/**
 * ListaHistorial.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cada compra con buscador; al abrirla se ven sus productos.
 *
 * POR QUÉ EXISTE: Para aclarar qué se llevó y cuándo, con un cliente o con un proveedor.
 *
 * DEPENDE DE: lib/historialCompras.ts, lib/historialProducto.ts (coincide)
 * USADO EN:   HistorialCompras.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { enPlural } from '@/lib/catalogo';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoDeCompra } from '@/lib/historialCompras';
import { coincide } from '@/lib/historialProducto';
import type { CompraHistorial } from '@/types/historialCompras';
import { TARJETA_FICHA } from '../productos/ficha/estilosFicha';
import { VacioErp } from '../VacioErp';

const POR_TANDA = 20;

export function RenglonesCompra({ c }: { c: CompraHistorial }) {
  return (
    <ul className="mb-2.5 flex flex-col gap-1.5 rounded-tile bg-light px-3 py-2.5 text-sm">
      {c.renglones.map((r) => (
        <li key={r.id} className="flex items-baseline justify-between gap-3">
          <span className="min-w-0"><span className="tabular">{r.cantidad.toLocaleString('es-GT')}</span> {enPlural(r.cantidad, r.presentacion.toLowerCase())} · {r.descripcion}</span>
          {r.bonificacion ? <Badge tone="mint">Bonificación</Badge> : <span className="flex-none"><CifraTabla monto={r.total} /></span>}
        </li>
      ))}
    </ul>
  );
}

function Compra({ c }: { c: CompraHistorial }) {
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-tile py-2.5 text-sm hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 font-semibold">{fechaConAnio(c.fecha)}{c.pendiente > 0 && <Badge tone="gold">Debe {formatCurrency(c.pendiente)}</Badge>}</span>
            <span className="block text-xs text-muted">{c.numero ?? 'Sin número'} · {c.renglones.length} {enPlural(c.renglones.length, 'producto')}</span>
          </span>
          <span className="flex-none font-semibold"><CifraTabla monto={c.total} /></span>
          <ChevronDown size={16} aria-hidden className="flex-none text-muted transition-transform group-open:rotate-180" />
        </summary>
        <RenglonesCompra c={c} />
      </details>
    </li>
  );
}

export function ListaHistorial({ compras }: { compras: CompraHistorial[] }) {
  const [texto, setTexto] = useState('');
  const [tope, setTope] = useState(POR_TANDA);
  const halladas = compras.filter((c) => coincide(`${textoDeCompra(c)} ${fechaConAnio(c.fecha)}`, texto));
  return (
    <section className={TARJETA_FICHA} aria-label="Historial de compras">
      <h2 className="font-semibold">Historial de compras</h2>
      <Input label="Buscar" type="search" value={texto} onChange={(e) => { setTexto(e.target.value); setTope(POR_TANDA); }} placeholder="Producto, número o fecha" />
      {halladas.length === 0 ? <VacioErp compacto mensaje="Ninguna compra coincide con la búsqueda." /> : (
        <ul className="flex flex-col divide-y divide-line">{halladas.slice(0, tope).map((c) => <Compra key={c.id} c={c} />)}</ul>
      )}
      {halladas.length > tope && <Button variant="soft" onClick={() => setTope((t) => t + POR_TANDA)}>Mostrar más ({halladas.length - tope})</Button>}
    </section>
  );
}
