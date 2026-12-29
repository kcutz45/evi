/**
 * TablaEntregas.tsx
 *
 * PROPÓSITO:  Las últimas entregas recibidas: proveedor, dónde y quién la recibió,
 *             total y si ya tiene su comprobante.
 * POR QUÉ EXISTE: Sale de ListaCompras al convertirse el resumen en un tablero. El
 *             filtro va dentro del buscador, como en Clientes y En ruta.
 * DEPENDE DE: lib/resumenRecepciones.ts, components/erp/BuscadorConFiltro.tsx
 * USADO EN:   components/erp/compras/inicio/TableroCompras.tsx
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronRight, Search, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { sinTildes } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { fechaConAnio, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { filtrarRecepciones, type FiltroRecepciones } from '@/lib/resumenRecepciones';
import { RUTA_NUEVA_FACTURA } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import { BuscadorConFiltro } from '../../BuscadorConFiltro';
import { Avatar } from '../../ficha/Avatar';
import { VacioErp } from '../../VacioErp';

const POR_TANDA = 10;
const ESTADO = 'inline-flex w-fit flex-none items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium';

// «Sin comprobante» lleva directo a registrarlo, con la entrega ya elegida.
function Estado({ r, puedeFacturar }: { r: Recepcion; puedeFacturar: boolean }) {
  if (r.facturada) return <span className={cn(ESTADO, 'bg-mint-soft text-mint-dark')}>Registrada</span>;
  if (!puedeFacturar) return <span className={cn(ESTADO, 'bg-gold-soft text-gold-ink')}>Sin comprobante</span>;
  return (
    <Link href={`${RUTA_NUEVA_FACTURA}?recepcion=${r.id}`} className={cn(ESTADO, 'min-h-11 gap-0.5 bg-gold-soft text-gold-ink ring-1 ring-gold hover:ring-gold-dark lg:min-h-0')}>
      Registrar <ChevronRight size={14} aria-hidden />
    </Link>
  );
}

function Fila({ r, recibio, puedeFacturar }: { r: Recepcion; recibio: string | undefined; puedeFacturar: boolean }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3 md:px-5">
      <span className="hidden sm:block"><Avatar nombre={r.proveedor} /></span>
      <div className="min-w-0 flex-1 lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center lg:gap-4">
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-dark">{r.proveedor}</p>
          <p className="text-xs text-muted">{r.numero} · {r.lineas} producto{r.lineas === 1 ? '' : 's'} · {fechaConAnio(hoyGT(new Date(r.fecha)))}</p>
        </div>
        <p className="min-w-0 break-words text-xs text-muted lg:text-sm">{r.ubicacion}{recibio && ` · Recibió ${recibio}`}</p>
      </div>
      <div className="flex flex-none flex-col items-end gap-1 lg:flex-row-reverse lg:items-center lg:gap-5">
        <Estado r={r} puedeFacturar={puedeFacturar} />
        <p className="text-sm font-semibold text-dark"><CifraTabla monto={r.valor} /></p>
      </div>
    </li>
  );
}

interface TablaEntregasProps { recepciones: Recepcion[]; nombres: ReadonlyMap<string, string>; puedeFacturar: boolean }

export function TablaEntregas({ recepciones, nombres, puedeFacturar }: TablaEntregasProps) {
  const [filtro, setFiltro] = useState<FiltroRecepciones>('todas');
  const [texto, setTexto] = useState('');
  const [visibles, setVisibles] = useState(POR_TANDA);
  const buscado = sinTildes(texto.trim());
  const lista = filtrarRecepciones(recepciones, filtro).filter((r) => sinTildes(`${r.proveedor} ${r.numero}`).includes(buscado));
  const cuenta = (f: FiltroRecepciones) => filtrarRecepciones(recepciones, f).length;
  if (recepciones.length === 0) return <VacioErp Icon={Truck} mensaje="Todavía no hay entregas. Al guardar una compra o recibir un pedido aparecerá aquí." />;
  return (
    <section aria-label="Últimas entregas" className="flex min-w-0 flex-col overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center md:justify-between md:px-5">
        <h2 className="text-base font-semibold tracking-tight">Últimas entregas</h2>
        <div className="md:w-[26rem]">
          <BuscadorConFiltro etiqueta="Buscar entrega" placeholder="Proveedor" texto={texto} onTexto={setTexto} filtro={filtro} onFiltro={setFiltro} opciones={[
            { valor: 'todas', texto: `Todas (${cuenta('todas')})` }, { valor: 'falta', texto: `Sin comprobante (${cuenta('falta')})` }, { valor: 'registradas', texto: `Registradas (${cuenta('registradas')})` },
          ]} />
        </div>
      </div>
      {lista.length === 0 ? <VacioErp compacto Icon={Search} mensaje="Ninguna entrega coincide." /> : (
        <ul className="divide-y divide-line">
          {lista.slice(0, visibles).map((r) => <Fila key={r.id} r={r} recibio={r.recibioId ? nombres.get(r.recibioId) : undefined} puedeFacturar={puedeFacturar} />)}
        </ul>
      )}
      {lista.length > visibles && (
        <button type="button" onClick={() => setVisibles((v) => v + POR_TANDA)} className="min-h-11 border-t border-line text-sm font-semibold text-primary hover:bg-light dark:text-dark">Ver más</button>
      )}
    </section>
  );
}
