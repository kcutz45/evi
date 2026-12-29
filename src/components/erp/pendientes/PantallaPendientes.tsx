/**
 * PantallaPendientes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pendientes: las autorizaciones que esperan respuesta y las
 *            decididas en la última semana. Quien decide (el Dueño o a
 *            quien se lo dé) aprueba o rechaza; los demás ven las suyas.
 *
 * POR QUÉ EXISTE: Fase 5: una venta que pasa el límite de fiado espera
 *            aquí el sí del Dueño. Solo pinta lo de hooks/useAutorizaciones.ts.
 *
 * DEPENDE DE: CabeceraPantalla, EsqueletoLista, TarjetaAutorizacion
 * USADO EN:   app/(erp)/pendientes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ClipboardCheck, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { RUTA_INICIO } from '@/lib/routes';
import type { Autorizacion, ListaAutorizaciones } from '@/types/clientes';
import { CabeceraPantalla } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import { VacioErp } from '../VacioErp';
import type { FondosPendientes } from './EntregarFondos';
import { TarjetaAutorizacion } from './TarjetaAutorizacion';

interface PantallaPendientesProps {
  datos: ListaAutorizaciones;
  isLoading: boolean;
  error: string | null;
  decidiendo: string | null;
  onRecargar: () => void;
  onDecidir: (id: string, aprobar: boolean, nota: string) => Promise<string | null>;
  fondos: FondosPendientes;
}

function Grupo({ titulo, lista, p }: { titulo: string; lista: Autorizacion[]; p: PantallaPendientesProps }) {
  if (lista.length === 0) return null;
  return (
    <section className="flex flex-col gap-3" aria-label={titulo}>
      <h2 className="text-sm font-semibold text-muted">{titulo}</h2>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {lista.map((a) => (
          <TarjetaAutorizacion key={a.id} autorizacion={a} puedeDecidir={p.datos.puedeDecidir}
            decidiendo={p.decidiendo === a.id} onDecidir={(ap, nota) => p.onDecidir(a.id, ap, nota)} fondos={p.fondos} />
        ))}
      </ul>
    </section>
  );
}

function Contenido({ p }: { p: PantallaPendientesProps }) {
  const lista = p.datos.lista;
  if (p.isLoading && lista.length === 0) return <EsqueletoLista />;
  if (p.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
        <p className="font-semibold">{p.error}</p><Button variant="soft" onClick={p.onRecargar}>Reintentar</Button>
      </div>
    );
  }
  if (lista.length === 0) {
    return <VacioErp Icon={ClipboardCheck} mensaje="No hay nada pendiente. Todo al día." />;
  }
  return (
    <>
      <Grupo titulo="Esperando respuesta" lista={lista.filter((a) => a.estado === 'pendiente')} p={p} />
      <Grupo titulo="Decididas esta semana" lista={lista.filter((a) => a.estado !== 'pendiente')} p={p} />
    </>
  );
}

export function PantallaPendientes(p: PantallaPendientesProps) {
  const esperando = p.datos.lista.filter((a) => a.estado === 'pendiente').length;
  return (
    <div className="flex flex-col gap-3.5">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={ClipboardCheck} titulo="Pendientes"
        frase={p.datos.puedeDecidir ? 'Autorizaciones por revisar.' : 'Sus solicitudes.'}
        detalle={p.isLoading || p.error ? undefined : `${esperando} esperando`} numeros={[]}
        accion={<Button variant="soft" icon={<RefreshCw size={16} aria-hidden />} onClick={p.onRecargar} disabled={p.isLoading}>Actualizar</Button>} />
      <Contenido p={p} />
    </div>
  );
}
