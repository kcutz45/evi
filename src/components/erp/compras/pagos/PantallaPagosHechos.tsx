/**
 * PantallaPagosHechos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla «Pagos realizados» (/compras/pagos): los pagos a proveedores mes a mes.
 *
 * POR QUÉ EXISTE: Separa lo ya pagado de lo que se debe (docs/PROPUESTA_COMPRAS.md, 28-dic-2026).
 *
 * DEPENDE DE: CabeceraPantalla, ListaPagosHechos, hooks/usePagosHechos.ts
 * USADO EN:   app/(erp)/compras/pagos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, ChevronLeft, ChevronRight, HandCoins, ReceiptText, Search, Truck } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import type { usePagosHechos } from '@/hooks/usePagosHechos';
import { sinTildes } from '@/lib/catalogo';
import { etiquetaDeMes } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_INICIO } from '@/lib/routes';
import { CabeceraPantalla } from '../../CabeceraPantalla';
import { EsqueletoLista } from '../../EsqueletoLista';
import { EstadoErp } from '../../EstadoErp';
import { VacioErp } from '../../VacioErp';
import { PestanasProveedores } from '../PestanasProveedores';
import { ListaPagosHechos } from './ListaPagosHechos';

type Datos = ReturnType<typeof usePagosHechos>;
const FLECHA = 'grid size-11 flex-none place-items-center rounded-tile text-dark hover:bg-light disabled:text-muted-faint lg:size-10';

function ElegirMes({ d }: { d: Datos }) {
  return (
    <div className="flex items-center justify-between rounded-tile bg-surface ring-1 ring-line sm:w-64">
      <button type="button" className={FLECHA} aria-label="Mes anterior" onClick={() => d.mover(-1)}><ChevronLeft size={18} aria-hidden /></button>
      <span className="text-sm font-semibold first-letter:uppercase" aria-live="polite">{etiquetaDeMes(d.mes)}</span>
      <button type="button" className={FLECHA} aria-label="Mes siguiente" disabled={d.esMesActual} onClick={() => d.mover(1)}><ChevronRight size={18} aria-hidden /></button>
    </div>
  );
}

function Cuerpo({ d, texto }: { d: Datos; texto: string }) {
  if (d.isLoading) return <EsqueletoLista />;
  if (d.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los pagos" mensaje={d.error} onReintentar={d.recargar} />;
  if (d.pagos.length === 0) return <VacioErp Icon={HandCoins} mensaje="No hay pagos a proveedores en este mes." />;
  const buscado = sinTildes(texto.trim());
  const visibles = d.pagos.filter((p) => sinTildes(`${p.proveedor} ${p.referencia ?? ''} ${p.documentos.join(' ')}`).includes(buscado));
  if (visibles.length === 0) return <VacioErp Icon={Search} mensaje="Ningún pago coincide con la búsqueda." />;
  return <ListaPagosHechos pagos={visibles} />;
}

export function PantallaPagosHechos({ d }: { d: Datos }) {
  const [texto, setTexto] = useState('');
  return (
    <div className="flex flex-col gap-3.5">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={HandCoins} titulo="Pagos realizados" frase="Lo que ya pagó a sus proveedores."
        numeros={d.isLoading || d.error ? [] : [
          { Icon: Banknote, valor: formatCurrency(d.total), texto: 'Pagado en el mes' },
          { Icon: ReceiptText, valor: String(d.cantidad), texto: d.cantidad === 1 ? 'Pago' : 'Pagos' },
          { Icon: Truck, valor: String(d.proveedores), texto: d.proveedores === 1 ? 'Proveedor' : 'Proveedores' },
        ]} />
      <PestanasProveedores />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <ElegirMes d={d} />
        <div className="min-w-0 flex-1">
          <Input icon={<Search size={18} aria-hidden />} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Proveedor, documento o boleta" aria-label="Buscar pagos" />
        </div>
      </div>
      <Cuerpo d={d} texto={texto} />
    </div>
  );
}
