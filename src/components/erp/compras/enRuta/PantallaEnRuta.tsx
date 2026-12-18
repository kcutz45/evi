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
import { CabeceraPantalla, type NumeroCabecera } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { Segmentado } from '@/components/erp/Segmentado';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import {
  filtrarComprasEnRuta,
  resumenEnRuta,
  type CompraEnRuta,
  type FiltroEnRuta,
  type ResumenEnRuta,
} from '@/lib/comprasEnRuta';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_COMPRAS, RUTA_QUE_COMPRAR } from '@/lib/routes';
import { TarjetaEnRuta } from './TarjetaEnRuta';

interface PantallaEnRutaProps {
  compras: readonly CompraEnRuta[];
  hoy: string;
  isLoading: boolean;
  error: string | null;
  // null: el rol no recibe mercadería.
  onRecibir: ((id: string) => void) | null;
  // Solo quien hace pedidos ve el enlace a la Recomendación (el Cajero vería «Tu rol no hace pedidos»).
  puedePedir: boolean;
  onReintentar: () => void;
}

const enlaceVacio = (
  <Link href={RUTA_QUE_COMPRAR} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-primary-dark underline-offset-2 hover:underline lg:min-h-0">
    Ver recomendación de compras
  </Link>
);

function ListaFiltrada({ compras, hoy, res, filtro, onFiltro, onRecibir, puedePedir }: {
  compras: readonly CompraEnRuta[]; hoy: string; res: ResumenEnRuta; puedePedir: boolean;
  filtro: FiltroEnRuta; onFiltro: (f: FiltroEnRuta) => void; onRecibir: ((id: string) => void) | null;
}) {
  const visibles = filtrarComprasEnRuta(compras, filtro, hoy);
  if (compras.length === 0) {
    return (
      <VacioErp Icon={CalendarClock} titulo="No hay compras en ruta"
        mensaje="Cuando registrés un pedido a proveedor o una compra en tránsito, aquí verás su fecha de llegada."
        accion={puedePedir && enlaceVacio} />
    );
  }
  return (
    <>
      <Segmentado etiqueta="Filtrar entregas" valor={filtro} onCambiar={onFiltro} opciones={[
        { valor: 'todas', texto: `Todas (${res.totalCompras})` },
        { valor: 'atrasadas', texto: `Atrasadas (${res.atrasadas})` },
        { valor: 'hoy', texto: `Hoy (${res.lleganHoy})` },
        { valor: 'semana', texto: 'Esta semana' },
      ]} />
      {visibles.length === 0 ? (
        <VacioErp compacto Icon={CalendarClock} mensaje="No hay compras en ruta para el período seleccionado." />
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">
          {visibles.map((c) => <TarjetaEnRuta key={c.id} compra={c} hoy={hoy} onRecibir={onRecibir} />)}
        </ul>
      )}
    </>
  );
}

export function PantallaEnRuta({ compras, hoy, isLoading, error, onRecibir, puedePedir, onReintentar }: PantallaEnRutaProps) {
  const [filtro, setFiltro] = useState<FiltroEnRuta>('todas');
  const res = resumenEnRuta(compras, hoy);
  const numeros: NumeroCabecera[] = [
    { Icon: Truck, valor: String(res.totalCompras), texto: res.totalCompras === 1 ? 'Compra en ruta' : 'Compras en ruta', onClick: () => setFiltro('todas') },
    { Icon: Wallet, valor: formatCurrency(res.montoTotal), texto: 'Monto en tránsito', onClick: () => setFiltro('todas') },
    { Icon: AlertTriangle, valor: String(res.atrasadas), texto: 'Atrasadas', alerta: res.atrasadas > 0, onClick: () => setFiltro('atrasadas') },
    { Icon: CalendarCheck, valor: String(res.lleganHoy), texto: 'Llegan hoy', onClick: () => setFiltro('hoy') },
  ];

  return (
    <div className="flex flex-col gap-4">
      <CabeceraPantalla volver={{ href: RUTA_COMPRAS, texto: 'Compras' }} Icon={Truck} titulo="En ruta"
        frase="Pedidos y compras directas en tránsito hacia tienda o bodega." numeros={numeros} />
      {error && (
        <VacioErp Icon={PackageX} titulo="No pudimos cargar las compras en ruta" mensaje={error}
          accion={<Button variant="soft" onClick={onReintentar}>Reintentar</Button>} />
      )}
      {!error && isLoading && compras.length === 0 && <EsqueletoLista />}
      {!error && !(isLoading && compras.length === 0) && (
        <ListaFiltrada compras={compras} hoy={hoy} res={res} filtro={filtro} onFiltro={setFiltro} onRecibir={onRecibir} puedePedir={puedePedir} />
      )}
    </div>
  );
}
