/**
 * ListaFacturas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Compras registradas: arriba el resumen (debés,
 *            vencido, papeles), la alerta de papeles que faltan y la lista
 *            con buscador y filtro (TablaCompras), pagar, anotar número y
 *            anular una compra mal registrada.
 *
 * POR QUÉ EXISTE: Lo que se le debe a cada proveedor y para cuándo, y
 *            pagarlo desde aquí. Solo pinta: los datos y las acciones
 *            vienen de hooks/useFacturas.ts.
 *
 * USADO EN:   app/(erp)/compras/facturas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { resumenCompras } from '@/lib/comprasRegistradas';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import type { CuentaDinero, DatosPago, Factura, FacturaAnulada } from '@/types/facturas';
import { EsqueletoLista } from '../EsqueletoLista';
import { HojaAnular } from './anular/HojaAnular';
import { HojaAnularEntrega } from './anular/HojaAnularEntrega';
import { HojaNumero } from './HojaNumero';
import { HojaPago } from './HojaPago';
import { PapelesPendientes } from './registradas/PapelesPendientes';
import { ResumenCompras } from './registradas/ResumenCompras';
import { TablaCompras, type FiltroLista } from './registradas/TablaCompras';

interface ListaFacturasProps {
  facturas: Factura[];
  anuladas: FacturaAnulada[];
  sinRegistrar: Recepcion[];
  cuentas: CuentaDinero[];
  isLoading: boolean;
  error: string | null;
  puedeEditar: boolean;
  puedeAnular: boolean;
  enviando: boolean;
  anulando: boolean;
  errorAnular: string | null;
  onReintentar: () => void;
  onAnular: (f: Factura, motivo: string, quedaMercaderia: boolean) => Promise<number | null>;
  onAnularEntrega: (r: Recepcion, motivo: string) => Promise<boolean>;
  onLimpiarAnular: () => void;
  onPagar: (f: Factura, monto: number, pago: DatosPago) => Promise<boolean>;
  onAnotar: (f: Factura, serie: string, numero: string) => Promise<boolean>;
}

type Abierta = { hoja: 'pagar' | 'numero' | 'anular'; factura: Factura } | { hoja: 'entrega'; entrega: Recepcion } | null;
type Abrir = (a: Abierta) => void;

function ErrorCarga({ error, onReintentar }: { error: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center ring-1 ring-gold">
      <p className="font-semibold text-gold-ink">No pudimos cargar tus compras.</p>
      <p className="text-sm font-normal text-gold-ink">{error}</p>
      <button type="button" onClick={onReintentar} className="inline-flex h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft">
        <RotateCw size={16} aria-hidden /> Reintentar
      </button>
    </div>
  );
}

function Cuerpo(props: ListaFacturasProps & { onAbrir: Abrir }) {
  const { facturas, anuladas, sinRegistrar, isLoading, error, puedeEditar, puedeAnular, onAbrir } = props;
  const [filtro, setFiltro] = useState<FiltroLista>('todas');
  if (isLoading && facturas.length === 0) return <EsqueletoLista />;
  if (error) return <ErrorCarga error={error} onReintentar={props.onReintentar} />;
  // Un cuadro del resumen cambia el filtro y baja hasta la lista.
  const verFiltro = (f: FiltroLista) => {
    setFiltro(f);
    document.getElementById('lista-compras')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <>
      <ResumenCompras r={resumenCompras(facturas, sinRegistrar)} puedeEditar={puedeEditar} onFiltro={verFiltro} />
      <PapelesPendientes sinRegistrar={sinRegistrar} sinNumero={facturas.filter((f) => f.sinNumero)} puedeEditar={puedeEditar}
        puedeAnular={puedeAnular} onAnotar={(f) => onAbrir({ hoja: 'numero', factura: f })}
        onAnularEntrega={(r) => onAbrir({ hoja: 'entrega', entrega: r })} />
      {facturas.length === 0 && anuladas.length === 0 ? (
        <p className="rounded-card bg-surface px-6 py-12 text-center text-sm font-medium text-muted ring-1 ring-line">Todavía no hay compras registradas.</p>
      ) : (
        <TablaCompras facturas={facturas} anuladas={anuladas} filtro={filtro} onFiltro={setFiltro} puedeEditar={puedeEditar} puedeAnular={puedeAnular}
          onPagar={(f) => onAbrir({ hoja: 'pagar', factura: f })} onAnotar={(f) => onAbrir({ hoja: 'numero', factura: f })}
          onAnular={(f) => onAbrir({ hoja: 'anular', factura: f })} />
      )}
    </>
  );
}

export function ListaFacturas(props: ListaFacturasProps) {
  const [abierta, setAbierta] = useState<Abierta>(null);
  const cerrar = () => setAbierta(null);
  const abrir: Abrir = (a) => { props.onLimpiarAnular(); setAbierta(a); };
  return (
    <div className="flex flex-col gap-5">
      {/* Con datos, el título va en la cabecera violeta (ResumenCompras). */}
      {((props.isLoading && props.facturas.length === 0) || props.error) && (
        <header>
          <Link href={RUTA_COMPRAS} className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-dark"><ArrowLeft size={14} aria-hidden /> Compras</Link>
          <h1 className="text-2xl font-semibold tracking-tight">Compras registradas</h1>
        </header>
      )}
      <Cuerpo {...props} onAbrir={abrir} />
      {abierta?.hoja === 'pagar' && (
        <HojaPago factura={abierta.factura} cuentas={props.cuentas} enviando={props.enviando} onCerrar={cerrar}
          onPagar={(monto, pago) => props.onPagar(abierta.factura, monto, pago)} />
      )}
      {abierta?.hoja === 'numero' && (
        <HojaNumero factura={abierta.factura} enviando={props.enviando} onCerrar={cerrar}
          onGuardar={(serie, numero) => props.onAnotar(abierta.factura, serie, numero)} />
      )}
      {abierta?.hoja === 'anular' && (
        <HojaAnular factura={abierta.factura} anulando={props.anulando} error={props.errorAnular} onCerrar={cerrar}
          onAnular={(motivo, queda) => props.onAnular(abierta.factura, motivo, queda)} />
      )}
      {abierta?.hoja === 'entrega' && (
        <HojaAnularEntrega entrega={abierta.entrega} anulando={props.anulando} error={props.errorAnular} onCerrar={cerrar}
          onAnular={(motivo) => props.onAnularEntrega(abierta.entrega, motivo)} />
      )}
    </div>
  );
}
