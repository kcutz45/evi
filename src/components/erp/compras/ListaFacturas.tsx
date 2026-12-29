/**
 * ListaFacturas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Historial de compras: lo comprado en el mes, los papeles que faltan y la lista; anotar número y anular.
 *
 * POR QUÉ EXISTE: La deuda y sus pagos viven aparte, en «Créditos activos» (docs/PROPUESTA_COMPRAS.md).
 *            Solo pinta: los datos vienen de hooks/useFacturas.ts.
 *
 * USADO EN:   app/(erp)/compras/facturas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { resumenCompras } from '@/lib/comprasRegistradas';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import type { Factura, FacturaAnulada } from '@/types/facturas';
import { EsqueletoLista } from '../EsqueletoLista';
import { VacioErp } from '../VacioErp';
import { HojaAnular } from './anular/HojaAnular';
import { HojaAnularEntrega } from './anular/HojaAnularEntrega';
import { HojaNumero } from './HojaNumero';
import { PapelesPendientes } from './registradas/PapelesPendientes';
import { ResumenCompras } from './registradas/ResumenCompras';
import { TablaCompras, type FiltroLista } from './registradas/TablaCompras';

interface ListaFacturasProps {
  facturas: Factura[];
  anuladas: FacturaAnulada[];
  sinRegistrar: Recepcion[];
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
  // Sin permiso de pagar, no se ofrece.
  onVerDeuda?: (f: Factura) => void;
  onAnotar: (f: Factura, serie: string, numero: string) => Promise<boolean>;
}

type Abierta = { hoja: 'numero' | 'anular'; factura: Factura } | { hoja: 'entrega'; entrega: Recepcion } | null;
type Abrir = (a: Abierta) => void;

function ErrorCarga({ error, onReintentar }: { error: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center ring-1 ring-gold">
      <p className="font-semibold text-gold-ink">No fue posible cargar sus compras.</p>
      <p className="text-sm font-normal text-gold-ink">{error}</p>
      <Button variant="soft" onClick={onReintentar}>Reintentar</Button>
    </div>
  );
}

function Cuerpo(props: ListaFacturasProps & { onAbrir: Abrir }) {
  const { facturas, anuladas, sinRegistrar, isLoading, error, puedeEditar, puedeAnular, onAbrir } = props;
  const [filtro, setFiltro] = useState<FiltroLista>('todas');
  if (isLoading && facturas.length === 0) return <EsqueletoLista />;
  if (error) return <ErrorCarga error={error} onReintentar={props.onReintentar} />;
  return (
    <>
      <ResumenCompras r={resumenCompras(facturas, sinRegistrar)} puedeEditar={puedeEditar} />
      <PapelesPendientes sinRegistrar={sinRegistrar} sinNumero={facturas.filter((f) => f.sinNumero)} puedeEditar={puedeEditar}
        puedeAnular={puedeAnular} onAnotar={(f) => onAbrir({ hoja: 'numero', factura: f })}
        onAnularEntrega={(r) => onAbrir({ hoja: 'entrega', entrega: r })} />
      {facturas.length === 0 && anuladas.length === 0 ? (
        <VacioErp Icon={FileText} mensaje="Todavía no hay compras registradas." />
      ) : (
        <TablaCompras facturas={facturas} anuladas={anuladas} filtro={filtro} onFiltro={setFiltro} puedeEditar={puedeEditar} puedeAnular={puedeAnular}
          onVerDeuda={props.onVerDeuda} onAnotar={(f) => onAbrir({ hoja: 'numero', factura: f })}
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
    <div className="flex flex-col gap-3.5">
      {/* Con datos, el título va en la cabecera (ResumenCompras). */}
      {((props.isLoading && props.facturas.length === 0) || props.error) && (
        <header>
          <Link href={RUTA_COMPRAS} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-dark lg:min-h-0"><ArrowLeft size={14} aria-hidden /> Resumen de compras</Link>
          <h1 className="text-2xl font-semibold tracking-tight">Historial de compras</h1>
        </header>
      )}
      <Cuerpo {...props} onAbrir={abrir} />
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
