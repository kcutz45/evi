/**
 * PasoRevisar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Último paso: qué se va a guardar, por qué y dónde, y cómo
 *            queda cada producto ("Tienda: 15 → 13"), con su valor.
 *
 * POR QUÉ EXISTE: Guardar no se puede deshacer. Ver el antes y el
 *            después en palabras de la tienda es la última oportunidad
 *            de notar un error (lugar equivocado, un cero de más).
 *
 * USADO EN:   components/erp/inventario/movimiento/AsistenteMovimiento.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ArrowRight } from 'lucide-react';
import type { FormaMovimiento } from '@/hooks/useMovimientoInventario';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { QUE_PASO, TITULO_PASO } from '@/lib/guiaMovimiento';
import { nombreBase } from '@/lib/inventario';
import { resumenMovimiento, type FilaResumen } from '@/lib/revisionMovimiento';
import type { DatosInventario, PasoMovimiento } from '@/types/inventario';
import { CAMPO } from '../CampoFila';

interface PasoRevisarProps {
  forma: FormaMovimiento;
  datos: DatosInventario;
}

function Dato({ titulo, valor, paso, forma }: { titulo: string; valor: string; paso: PasoMovimiento; forma: FormaMovimiento }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2 last:border-0">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{titulo}</p>
        <p className="font-semibold">{valor}</p>
      </div>
      <button type="button" onClick={() => forma.irA(forma.pasos.indexOf(paso))} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary hover:underline lg:min-h-0 lg:px-0">Cambiar</button>
    </div>
  );
}

function Cambio({ lugar, antes, despues }: { lugar: string; antes: number; despues: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium">
      {lugar}: {antes} <ArrowRight size={12} aria-label="queda" />
      <span className={cn('font-semibold', despues < antes ? 'text-gold-dark' : 'text-mint-dark')}>
        {despues} ({despues > antes ? '+' : '−'}{Math.round(Math.abs(despues - antes) * 1000) / 1000})
      </span>
    </span>
  );
}

function Fila({ f, origen, destino }: { f: FilaResumen; origen: string; destino: string }) {
  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="font-semibold">{f.nombre}{f.lote && <span className="text-xs font-medium text-muted"> · lote {f.lote}</span>}</p>
        <div className="flex flex-wrap gap-x-3">
          <Cambio lugar={origen} antes={f.antes} despues={f.despues} />
          {f.destinoAntes !== null && f.destinoDespues !== null && <Cambio lugar={destino} antes={f.destinoAntes} despues={f.destinoDespues} />}
        </div>
        <p className="text-xs font-normal text-muted">En {enPlural(2, nombreBase(f.producto).toLowerCase())}</p>
      </div>
      <p className="flex-none font-semibold"><CifraTabla monto={f.valor} /></p>
    </li>
  );
}

export function PasoRevisar({ forma, datos }: PasoRevisarProps) {
  const nombre = (id: string) => datos.ubicaciones.find((u) => u.id === id)?.nombre ?? '';
  const traslado = forma.tipo === 'traslado';
  const filas = resumenMovimiento(forma.efectivas, { datos, tipo: forma.tipo, modo: forma.modo, origen: forma.origen, destino: forma.destino });
  const sinCosto = filas.some((f) => f.valor === 0);
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">{TITULO_PASO.revisar.nombre}</h2>
        <p className="text-sm font-normal text-muted">Consulte cómo queda cada producto. Al guardar no se puede deshacer: se corrige con otro ajuste.</p>
      </div>
      <div className="rounded-card bg-light px-4 py-1">
        <Dato titulo="Qué pasó" valor={QUE_PASO[forma.tipo].nombre} paso="tipo" forma={forma} />
        {!traslado && <Dato titulo="Por qué" valor={forma.razon ?? '—'} paso="motivo" forma={forma} />}
        <Dato titulo="Dónde" valor={traslado ? `De ${nombre(forma.origen)} a ${nombre(forma.destino)}` : nombre(forma.origen)} paso="donde" forma={forma} />
      </div>
      <ul className="divide-y divide-line">{filas.map((f) => <Fila key={f.clave} f={f} origen={nombre(forma.origen)} destino={nombre(forma.destino)} />)}</ul>
      <div className="flex items-center justify-between rounded-card bg-light px-4 py-3">
        <p className="text-sm font-medium text-muted">{traslado ? 'Vale lo que se mueve' : forma.tipo === 'merma' ? 'Pérdida' : 'Valor del ajuste'}</p>
        <p className="tabular whitespace-nowrap text-2xl font-semibold tracking-tight">{formatCurrency(forma.valor)}</p>
      </div>
      {sinCosto && <p className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">Hay productos sin costo: valen Q0.00 hasta su primera compra.</p>}
      {traslado && (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Nota (opcional)</span>
          <input value={forma.motivo.detalle} onChange={(e) => forma.setMotivo({ ...forma.motivo, detalle: e.target.value })}
            className={CAMPO} placeholder="Ej. para el fin de semana" />
        </label>
      )}
    </section>
  );
}
