/**
 * ListaFacturas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Compras registradas: arriba el resumen (debés,
 *            vencido, papeles), la alerta de papeles que faltan y la lista
 *            con filtro (todas, por pagar, pagadas), pagar y anotar número.
 *
 * POR QUÉ EXISTE: Lo que se le debe a cada proveedor y para cuándo, y
 *            pagarlo desde aquí. Solo pinta: los datos y las acciones
 *            vienen de hooks/useFacturas.ts.
 *
 * USADO EN:   app/(erp)/compras/facturas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, FilePlus2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { filtrarCompras, resumenCompras, type FiltroCompras } from '@/lib/comprasRegistradas';
import { RUTA_COMPRAS, RUTA_NUEVA_FACTURA } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import type { CuentaDinero, DatosPago, Factura } from '@/types/facturas';
import { EsqueletoLista } from '../EsqueletoLista';
import { enCascada } from '../movimiento';
import { Segmentado } from '../Segmentado';
import { COLUMNAS_FACTURA, FilaFactura } from './FilaFactura';
import { HojaNumero } from './HojaNumero';
import { HojaPago } from './HojaPago';
import { PapelesPendientes } from './registradas/PapelesPendientes';
import { ResumenCompras } from './registradas/ResumenCompras';

interface ListaFacturasProps {
  facturas: Factura[];
  sinRegistrar: Recepcion[];
  cuentas: CuentaDinero[];
  isLoading: boolean;
  error: string | null;
  puedeEditar: boolean;
  enviando: boolean;
  onPagar: (f: Factura, monto: number, pago: DatosPago) => Promise<boolean>;
  onAnotar: (f: Factura, serie: string, numero: string) => Promise<boolean>;
}

type Abierta = { hoja: 'pagar' | 'numero'; factura: Factura } | null;
type Abrir = (a: Abierta) => void;

const VACIO = 'rounded-card bg-surface px-6 py-12 text-center text-sm font-bold text-muted ring-1 ring-line';

function Tabla({ facturas, puedeEditar, onAbrir }: { facturas: Factura[]; puedeEditar: boolean; onAbrir: Abrir }) {
  if (facturas.length === 0) return <p className={VACIO}>No hay compras en este filtro.</p>;
  return (
    <div className="flex flex-col gap-2">
      <div className={`hidden gap-x-4 px-4 text-xs font-black uppercase tracking-wide text-muted lg:grid ${COLUMNAS_FACTURA}`} aria-hidden>
        <span>Documento</span><span>Proveedor</span><span>Fecha</span><span className="text-right">Total</span><span className="text-right">Estado</span>
      </div>
      <ul className="flex flex-col gap-2">
        {facturas.map((f, i) => (
          <FilaFactura key={f.id} f={f} puedeEditar={puedeEditar} className={enCascada(i)}
            onPagar={() => onAbrir({ hoja: 'pagar', factura: f })} onAnotar={() => onAbrir({ hoja: 'numero', factura: f })} />
        ))}
      </ul>
    </div>
  );
}

function Cuerpo(props: ListaFacturasProps & { onAbrir: Abrir }) {
  const { facturas, sinRegistrar, isLoading, error, puedeEditar, onAbrir } = props;
  const [filtro, setFiltro] = useState<FiltroCompras>('todas');
  if (isLoading && facturas.length === 0) return <EsqueletoLista />;
  if (error) return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-extrabold text-gold-ink">{error}</p>;
  const cuenta = (f: FiltroCompras) => filtrarCompras(facturas, f).length;
  return (
    <>
      {/* La alerta va primero: en celular los recuadros la empujarían fuera de la vista. */}
      <PapelesPendientes sinRegistrar={sinRegistrar} sinNumero={facturas.filter((f) => f.sinNumero)} puedeEditar={puedeEditar}
        onAnotar={(f) => onAbrir({ hoja: 'numero', factura: f })} />
      <ResumenCompras r={resumenCompras(facturas, sinRegistrar)} />
      {facturas.length === 0 ? (
        <p className={VACIO}>Todavía no hay compras registradas.</p>
      ) : (
        <section aria-label="Compras" className="flex flex-col gap-3">
          <Segmentado etiqueta="Qué compras ver" valor={filtro} onCambiar={setFiltro} opciones={[
            { valor: 'todas', texto: `Todas (${cuenta('todas')})` },
            { valor: 'debe', texto: `Por pagar (${cuenta('debe')})` },
            { valor: 'pagadas', texto: `Pagadas (${cuenta('pagadas')})` },
          ]} />
          <Tabla facturas={filtrarCompras(facturas, filtro)} puedeEditar={puedeEditar} onAbrir={onAbrir} />
        </section>
      )}
    </>
  );
}

export function ListaFacturas(props: ListaFacturasProps) {
  const [abierta, setAbierta] = useState<Abierta>(null);
  const cerrar = () => setAbierta(null);
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={RUTA_COMPRAS} className="inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-dark"><ArrowLeft size={14} aria-hidden /> Compras</Link>
          <h1 className="text-2xl font-black tracking-tight">Compras registradas</h1>
          <p className="text-sm font-bold text-muted">Lo que le compraste a tus proveedores, lo que debés y los papeles que faltan.</p>
        </div>
        {props.puedeEditar && (
          <Link href={RUTA_NUEVA_FACTURA} className="inline-flex h-12 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-black text-fuerte-ink hover:bg-fuerte-soft">
            <FilePlus2 size={18} aria-hidden /> Registrar compra
          </Link>
        )}
      </header>
      <Cuerpo {...props} onAbrir={setAbierta} />
      {abierta?.hoja === 'pagar' && (
        <HojaPago factura={abierta.factura} cuentas={props.cuentas} enviando={props.enviando} onCerrar={cerrar}
          onPagar={(monto, pago) => props.onPagar(abierta.factura, monto, pago)} />
      )}
      {abierta?.hoja === 'numero' && (
        <HojaNumero factura={abierta.factura} enviando={props.enviando} onCerrar={cerrar}
          onGuardar={(serie, numero) => props.onAnotar(abierta.factura, serie, numero)} />
      )}
    </div>
  );
}
