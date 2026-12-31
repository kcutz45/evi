/**
 * PantallaSueldos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los empleados del negocio: marcar su día y pagarles.
 *
 * POR QUÉ EXISTE: El dueño paga cada día (30-dic-2026). Quien solo marca días
 *            ve la lista sin montos.
 *
 * DEPENDE DE: hooks/useSueldos.ts, ./FilaEmpleado.tsx, ./VentanasSueldos.tsx
 * USADO EN:   app/(erp)/sueldos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, ChevronLeft, ChevronRight, Clock, MapPin, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useSueldos, type Sueldos } from '@/hooks/useSueldos';
import { sumarDias } from '@/lib/calendarioPedidos';
import { fechaLarga } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { totalesSueldos } from '@/lib/sueldos';
import type { TableroSueldos } from '@/types/sueldos';
import { AvisoErp } from '../AvisoErp';
import { VolverConfiguracion } from '../configuracion/VolverConfiguracion';
import { EsqueletoLista } from '../EsqueletoLista';
import { EstadoErp } from '../EstadoErp';
import { TarjetasCifra, type CifraResumen } from '../TarjetaCifra';
import { VacioErp } from '../VacioErp';
import { FilaEmpleado } from './FilaEmpleado';
import { VentanasSueldos, type VentanaSueldos } from './VentanasSueldos';

const FLECHA = 'grid size-11 flex-none place-items-center rounded-tile text-dark hover:bg-light disabled:text-muted-faint lg:size-10';
const empleados = (n: number) => `${n} ${n === 1 ? 'empleado' : 'empleados'}`;

function cifras(t: TableroSueldos): CifraResumen[] {
  const x = totalesSueldos(t);
  return [
    { titulo: 'Pendiente de pago', valor: formatCurrency(x.pendiente), detalle: empleados(x.cuantos), Icon: Clock },
    { titulo: 'Pagado en el mes', valor: formatCurrency(t.pagadoMes), detalle: 'Incluye adelantos', Icon: Banknote },
  ];
}

function ElegirDia({ s }: { s: Sueldos }) {
  const esHoy = s.fecha === s.hoy;
  return (
    <div className="flex items-center justify-between rounded-tile bg-surface ring-1 ring-line sm:w-72">
      <button type="button" className={FLECHA} aria-label="Día anterior" disabled={s.fecha <= s.desde} onClick={() => s.setFecha(sumarDias(s.fecha, -1))}><ChevronLeft size={18} aria-hidden /></button>
      <span className="text-sm font-semibold first-letter:uppercase" aria-live="polite">{esHoy ? 'Hoy' : fechaLarga(s.fecha)}</span>
      <button type="button" className={FLECHA} aria-label="Día siguiente" disabled={esHoy} onClick={() => s.setFecha(sumarDias(s.fecha, 1))}><ChevronRight size={18} aria-hidden /></button>
    </div>
  );
}

function Lista({ s, t, abrir }: { s: Sueldos; t: TableroSueldos; abrir: (v: VentanaSueldos) => void }) {
  if (t.empleados.length === 0) return <VacioErp Icon={Users} mensaje={t.paga ? 'Agregue a sus empleados para llevar sus días y pagos.' : 'No hay empleados registrados.'} />;
  return (
    <ul aria-label="Empleados" className="divide-y divide-line overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      {t.empleados.map((e) => (
        <FilaEmpleado key={e.id} e={e} hoy={s.hoy} esHoy={s.fecha === s.hoy} onMarcar={(parte) => { if (!s.enviando) void s.marcar(e.id, parte); }}
          onPagar={() => abrir({ hoja: 'pagar', id: e.id })} onVer={() => abrir({ hoja: 'pagos', id: e.id })}
          onHoras={() => abrir({ hoja: 'horas', id: e.id })} onRevisar={s.setFecha} />
      ))}
    </ul>
  );
}

export function PantallaSueldos({ companyId, negocio, esDueno }: { companyId: string; negocio: string; esDueno: boolean }) {
  const s = useSueldos(companyId);
  const [abierta, setAbierta] = useState<VentanaSueldos>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const t = s.data;
  // El aviso ya trae su botón: el ícono de arriba sale cuando está fijada.
  const faltaLugar = Boolean(esDueno && t && t.lugar === null && t.empleados.some((e) => e.vinculado));
  const abrir = (v: VentanaSueldos) => { s.limpiar(); setAbierta(v); };
  return (
    <div className="flex flex-col gap-4">
      <VolverConfiguracion />
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-xl font-semibold tracking-tight text-dark md:text-3xl">Sueldos</h1>
        {t?.paga && <Button onClick={() => abrir({ hoja: 'nuevo' })} icon={<Plus size={17} aria-hidden />}>Agregar empleado</Button>}
        {t?.paga && <Button variant="soft" onClick={() => abrir({ hoja: 'apoyo' })}>Pagar apoyo</Button>}
        {t && esDueno && !faltaLugar && <Button variant="soft" aria-label="Ubicación del negocio" title="Ubicación del negocio" onClick={() => abrir({ hoja: 'ubicacion' })}><MapPin size={17} aria-hidden /></Button>}
        <div className="w-full sm:order-2 sm:w-auto"><ElegirDia s={s} /></div>
      </header>
      {!t && !s.error && <EsqueletoLista />}
      {s.error && <EstadoErp tipo="error" titulo="No fue posible cargar los sueldos" mensaje={s.error} onReintentar={s.recargar} />}
      {t && !s.error && (
        <>
          {t.paga && t.empleados.length > 0 && <TarjetasCifra etiqueta="Resumen de sueldos" cifras={cifras(t)} />}
          {!abierta && s.errorEnvio && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{s.errorEnvio}</p>}
          {faltaLugar && (
            <div className="flex flex-col gap-2.5 rounded-tile bg-gold-soft p-3 sm:flex-row sm:items-center sm:gap-4 sm:py-2 sm:pl-3.5">
              <p className="text-sm font-medium text-gold-ink">Falta la ubicación del negocio para comprobar las entradas.</p>
              <Button variant="soft" icon={<MapPin size={16} aria-hidden />} onClick={() => abrir({ hoja: 'ubicacion' })}>Fijar ubicación</Button>
            </div>
          )}
          <Lista s={s} t={t} abrir={abrir} />
          <VentanasSueldos s={s} t={t} companyId={companyId} negocio={negocio} esDueno={esDueno} abierta={abierta} abrir={abrir} onListo={setAviso} />
        </>
      )}
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </div>
  );
}
