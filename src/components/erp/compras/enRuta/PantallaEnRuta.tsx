/**
 * PantallaEnRuta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla pura «En ruta» (Punto 69): cabecera con 4 cifras,
 *            filtros por llegada (Todas · Atrasadas · Hoy · Esta semana),
 *            listado de tarjetas y estados de carga, vacío y error.
 *
 * POR QUÉ EXISTE: Ver de un vistazo qué viene, cuándo llega y qué está
 *            atrasado. Los datos llegan por props (lib/enRutaDesdePedidos.ts).
 *
 * DEPENDE DE: CabeceraPantalla, Segmentado, EsqueletoLista, VacioErp,
 *             TarjetaEnRuta, lib/comprasEnRuta.ts
 * USADO EN:   app/(erp)/compras/en-camino/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, CalendarCheck, CalendarClock, PackageX, Truck, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { BuscadorConFiltro } from '@/components/erp/BuscadorConFiltro';
import { CabeceraPantalla, type NumeroCabecera } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import {
  filtrarComprasEnRuta,
  resumenEnRuta,
  type CompraEnRuta,
  type FiltroEnRuta,
  type ResumenEnRuta,
} from '@/lib/comprasEnRuta';
import { useVeCostos } from '@/hooks/useVeCostos';
import { sinTildes } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_COMPRAS, RUTA_QUE_COMPRAR } from '@/lib/routes';
import { DetalleEnRuta, type AccionesRuta } from './DetalleEnRuta';
import { TarjetaEnRuta } from './TarjetaEnRuta';

interface PantallaEnRutaProps {
  compras: readonly CompraEnRuta[];
  hoy: string;
  isLoading: boolean;
  error: string | null;
  acciones: AccionesRuta;
  // Solo quien hace pedidos ve el enlace a la Recomendación (el Cajero vería «Tu rol no hace pedidos»).
  puedePedir: boolean;
  onReintentar: () => void;
}

const enlaceVacio = (
  <Link href={RUTA_QUE_COMPRAR} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-primary-dark underline-offset-2 hover:underline lg:min-h-0">
    Ver recomendación de compras
  </Link>
);

const PC = '(min-width: 1024px)';
const GRUPOS: { titulo: string; toca: (c: CompraEnRuta, hoy: string) => boolean }[] = [
  { titulo: 'Atrasados', toca: (c, hoy) => c.fechaEsperada < hoy },
  { titulo: 'Por recibir hoy', toca: (c, hoy) => c.fechaEsperada === hoy },
  { titulo: 'Próximas entregas', toca: (c, hoy) => c.fechaEsperada > hoy },
];

function Grupos({ visibles, hoy, elegidaId, onElegir }: { visibles: CompraEnRuta[]; hoy: string; elegidaId: string | undefined; onElegir: (id: string) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {GRUPOS.map(({ titulo, toca }) => {
        const suyas = visibles.filter((c) => toca(c, hoy));
        if (suyas.length === 0) return null;
        return (
          <section key={titulo} aria-label={titulo} className="flex flex-col gap-2.5">
            <h2 className="text-sm font-semibold text-dark">{titulo} <span className="font-medium text-muted">({suyas.length})</span></h2>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 2xl:grid-cols-2">
              {suyas.map((c) => <TarjetaEnRuta key={c.id} compra={c} hoy={hoy} elegida={c.id === elegidaId} onElegir={() => onElegir(c.id)} />)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ListaFiltrada({ compras, hoy, res, filtro, onFiltro, acciones, puedePedir }: {
  compras: readonly CompraEnRuta[]; hoy: string; res: ResumenEnRuta; puedePedir: boolean;
  filtro: FiltroEnRuta; onFiltro: (f: FiltroEnRuta) => void; acciones: AccionesRuta;
}) {
  const [texto, setTexto] = useState('');
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const [enHoja, setEnHoja] = useState(false);
  const buscado = sinTildes(texto.trim());
  const visibles = filtrarComprasEnRuta(compras, filtro, hoy).filter((c) => sinTildes(`${c.proveedor} ${c.numero}`).includes(buscado));
  // En PC siempre hay uno a la vista: el elegido o el primero.
  const elegida = visibles.find((c) => c.id === elegidaId) ?? visibles[0];
  const elegir = (id: string) => { setElegidaId(id); setEnHoja(!window.matchMedia(PC).matches); };
  if (compras.length === 0) {
    return <VacioErp Icon={CalendarClock} titulo="No hay nada por recibir" mensaje="Las compras en camino y los pedidos aparecerán aquí." accion={puedePedir && enlaceVacio} />;
  }
  return (
    <>
      <BuscadorConFiltro etiqueta="Buscar entrega" placeholder="Proveedor" texto={texto} onTexto={setTexto} filtro={filtro} onFiltro={onFiltro} opciones={[
        { valor: 'todas', texto: `Todas (${res.totalCompras})` }, { valor: 'atrasadas', texto: `Atrasadas (${res.atrasadas})` },
        { valor: 'hoy', texto: `Llegan hoy (${res.lleganHoy})` }, { valor: 'semana', texto: 'Esta semana' },
      ]} />
      {!elegida ? <VacioErp compacto Icon={CalendarClock} mensaje="Ninguna entrega coincide." /> : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
          <Grupos visibles={visibles} hoy={hoy} elegidaId={elegida.id} onElegir={elegir} />
          <aside key={elegida.id} aria-label="Detalle de la entrega" className="hidden rounded-sheet bg-surface p-5 shadow-card ring-1 ring-line motion-safe:animate-desliza lg:sticky lg:top-4 lg:block">
            <h2 className="break-words text-base font-semibold">{elegida.proveedor}</h2>
            <p className="mb-4 text-xs text-muted">{elegida.numero}</p>
            <DetalleEnRuta compra={elegida} hoy={hoy} acciones={acciones} />
          </aside>
        </div>
      )}
      {enHoja && elegida && <Hoja titulo={elegida.proveedor} subtitulo={elegida.numero} onCerrar={() => setEnHoja(false)}><DetalleEnRuta compra={elegida} hoy={hoy} acciones={acciones} /></Hoja>}
    </>
  );
}

export function PantallaEnRuta({ compras, hoy, isLoading, error, acciones, puedePedir, onReintentar }: PantallaEnRutaProps) {
  const [filtro, setFiltro] = useState<FiltroEnRuta>('todas');
  const res = resumenEnRuta(compras, hoy);
  const veCostos = useVeCostos();
  const numeros: NumeroCabecera[] = [
    { Icon: Truck, valor: String(res.totalCompras), texto: 'En camino', onClick: () => setFiltro('todas') },
    ...(veCostos ? [{ Icon: Wallet, valor: formatCurrency(res.montoTotal), texto: 'Monto en tránsito', onClick: () => setFiltro('todas') }] : []),
    { Icon: AlertTriangle, valor: String(res.atrasadas), texto: 'Atrasadas', alerta: res.atrasadas > 0, onClick: () => setFiltro('atrasadas') },
    { Icon: CalendarCheck, valor: String(res.lleganHoy), texto: 'Llegan hoy', onClick: () => setFiltro('hoy') },
  ];

  return (
    <div className="flex flex-col gap-3">
      <CabeceraPantalla volver={veCostos ? { href: RUTA_COMPRAS, texto: 'Compras' } : undefined} Icon={Truck} titulo="Por recibir"
        frase="Compras en camino y pedidos a proveedores." numeros={numeros} />
      {error && (
        <VacioErp Icon={PackageX} titulo="No fue posible cargar las entregas pendientes" mensaje={error}
          accion={<Button variant="soft" onClick={onReintentar}>Reintentar</Button>} />
      )}
      {!error && isLoading && compras.length === 0 && <EsqueletoLista />}
      {!error && !(isLoading && compras.length === 0) && (
        <ListaFiltrada compras={compras} hoy={hoy} res={res} filtro={filtro} onFiltro={setFiltro} acciones={acciones} puedePedir={puedePedir} />
      )}
    </div>
  );
}
