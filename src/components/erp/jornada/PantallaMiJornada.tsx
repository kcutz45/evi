/**
 * PantallaMiJornada.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo del empleado: marcar, ver sus días y horas, lo que se le debe
 *            y confirmar que recibió cada pago.
 *
 * POR QUÉ EXISTE: Si solo lo lleva el Gerente, se puede dejar de pagar a
 *            alguien (dueño, 30-dic-2026). Aquí cada quien lo comprueba.
 *
 * DEPENDE DE: hooks/useMiJornada.ts, lib/jornadas.ts, lib/sueldos.ts
 * USADO EN:   app/(erp)/mi-jornada/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useMiJornada } from '@/hooks/useMiJornada';
import { fechaCorta, horaGT, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoHoras } from '@/lib/jornadas';
import { pagaPorDias, PARTES_DIA, textoForma } from '@/lib/sueldos';
import type { MiDia, MiJornada, MiPago } from '@/types/jornada';
import type { FormaPago } from '@/types/sueldos';
import { EsqueletoLista } from '../EsqueletoLista';
import { EstadoErp } from '../EstadoErp';
import { AyudaUbicacion } from '../sueldos/AyudaUbicacion';

const LISTA = 'divide-y divide-line overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line';
const FILA = 'flex min-h-14 items-center gap-3 px-4 py-2.5';
const TITULO = 'text-sm font-semibold text-dark';

function Marcar({ entrada }: { entrada: string | null }) {
  const { marcar, enviando, error, falla } = useMiJornada();
  return (
    <section aria-label="Marcar" className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <p className="text-lg font-semibold text-dark">{entrada ? `Entrada ${horaGT(entrada)}` : 'No ha marcado su entrada'}</p>
      <Button size="lg" className="w-full sm:w-auto sm:self-start" disabled={enviando} onClick={() => void marcar(entrada ? 'salida' : 'entrada')}>
        {enviando ? 'Marcando…' : entrada ? 'Marcar salida' : 'Marcar entrada'}
      </Button>
      {error && <p role="alert" className="text-sm font-medium text-gold-ink">{error}</p>}
      {falla && !enviando && <AyudaUbicacion falla={falla} />}
      <p className="text-xs text-muted">Al marcar, y mientras tiene EVI abierto, se guarda a qué distancia está del negocio.</p>
    </section>
  );
}

function estadoDelDia(d: MiDia, forma: FormaPago, trabajando: boolean): string {
  if (trabajando) return 'Trabajando';
  if (d.sinSalida) return 'Sin salida: avise al encargado';
  if (!pagaPorDias(forma)) return 'Registrado';
  if (d.pagado) return 'Pagado';
  // Por hora no hay nada que decidir: sin minutos no hay pago.
  if (d.parte === null) return forma === 'hora' ? 'Sin pago' : 'En revisión';
  return d.monto ? 'Pendiente de pago' : 'Sin pago';
}

function Dia({ d, forma, trabajando, hoy }: { d: MiDia; forma: FormaPago; trabajando: boolean; hoy: string }) {
  const marca = d.parte && d.minutos === 0 ? PARTES_DIA.find((p) => p.valor === d.parte)?.texto : null;
  return (
    <li className={FILA}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-dark">{fechaCorta(d.fecha, hoy)}</span>
        <span className="block text-xs text-muted">{[marca ?? (d.minutos ? textoHoras(d.minutos) : null), estadoDelDia(d, forma, trabajando)].filter(Boolean).join(' · ')}</span>
      </span>
      {pagaPorDias(forma) && d.monto ? <span className="tabular text-sm font-semibold text-dark">{formatCurrency(d.monto)}</span> : null}
    </li>
  );
}

function Pago({ p, hoy }: { p: MiPago; hoy: string }) {
  const { confirmar, enviando } = useMiJornada();
  return (
    <li className={`${FILA} flex-wrap`}>
      <span className="min-w-0 flex-1">
        <span className="tabular block text-sm font-semibold text-dark">{formatCurrency(p.total)}</span>
        <span className="block text-xs text-muted">{p.clase === 'adelanto' ? 'Adelanto' : 'Pago'} · {fechaCorta(p.fecha, hoy)} · {p.numero}</span>
      </span>
      {p.recibido
        ? <span className="inline-flex items-center gap-1.5 text-sm font-medium text-mint-ink dark:text-mint-dark"><CircleCheck size={16} aria-hidden /> Recibido</span>
        : <Button variant="soft" disabled={enviando} onClick={() => void confirmar(p.id)}>Confirmar recibido</Button>}
    </li>
  );
}

function Contenido({ datos }: { datos: MiJornada }) {
  const hoy = hoyGT();
  const { empleado: e, dias, pagos } = datos;
  return (
    <>
      <Marcar entrada={datos.entrada} />
      {e.adelanto > 0 && <p className="tabular rounded-tile bg-light px-3.5 py-2.5 text-sm text-dark ring-1 ring-line">Adelanto por descontar: <b>{formatCurrency(e.adelanto)}</b></p>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h2 className={TITULO}>Mis días</h2>
          {dias.length === 0 ? <p className="text-sm text-muted">No hay días registrados.</p>
            : <ul className={LISTA}>{dias.map((d) => <Dia key={d.fecha} d={d} forma={e.forma} trabajando={Boolean(datos.entrada) && d.fecha === hoyGT(new Date(datos.entrada ?? ''))} hoy={hoy} />)}</ul>}
        </section>
        <section className="flex flex-col gap-2">
          <h2 className={TITULO}>Mis pagos</h2>
          {pagos.length === 0 ? <p className="text-sm text-muted">No hay pagos registrados.</p>
            : <ul className={LISTA}>{pagos.map((p) => <Pago key={p.id} p={p} hoy={hoy} />)}</ul>}
        </section>
      </div>
    </>
  );
}

export function PantallaMiJornada({ companyId }: { companyId: string }) {
  const { datos, cargado, errorCarga, cargar } = useMiJornada();
  const e = datos?.empleado;
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-dark md:text-3xl">Mi jornada</h1>
        {e && <p className="tabular text-sm text-muted">{e.nombre} · {formatCurrency(e.monto)} {textoForma(e.forma)}</p>}
      </header>
      {!cargado && <EsqueletoLista />}
      {cargado && !datos && errorCarga && <EstadoErp tipo="error" titulo="No fue posible cargar su jornada" mensaje={errorCarga} onReintentar={() => void cargar(companyId)} />}
      {cargado && !datos && !errorCarga && <EstadoErp tipo="sin-empresa" titulo="Su usuario no está vinculado" mensaje="Pida al Dueño que lo vincule en Sueldos." />}
      {datos && <Contenido datos={datos} />}
    </div>
  );
}
