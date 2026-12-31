/**
 * PantallaGastos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los gastos del negocio por mes: cuánto se gastó, en qué, y los
 *            gastos fijos por pagar.
 *
 * POR QUÉ EXISTE: El dueño quiere gastos fijos, variables y otros por cada
 *            negocio (30-dic-2026). El Cajero ve solo los que registró.
 *
 * DEPENDE DE: hooks/useGastos.ts, ./ListaGastos.tsx, ./PanelFijos.tsx, ./HojaGasto.tsx,
 *             ./HojaFijo.tsx, ./HojaDetalleGasto.tsx
 * USADO EN:   app/(erp)/gastos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CalendarClock, Plus, Receipt, TrendingDown, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useGastos, type Gastos } from '@/hooks/useGastos';
import { formatCurrency } from '@/lib/formatCurrency';
import { TEXTO_TIPO_GASTO, TIPOS_GASTO, totalesDelMes } from '@/lib/gastos';
import type { Gasto, GastoFijo, MesDeGastos } from '@/types/gastos';
import { AvisoErp } from '../AvisoErp';
import { ElegirMes } from '../ElegirMes';
import { VolverConfiguracion } from '../configuracion/VolverConfiguracion';
import { EsqueletoLista } from '../EsqueletoLista';
import { EstadoErp } from '../EstadoErp';
import { TarjetasCifra, type CifraResumen } from '../TarjetaCifra';
import { HojaDetalleGasto } from './HojaDetalleGasto';
import { HojaFijo } from './HojaFijo';
import { HojaGasto } from './HojaGasto';
import { ListaGastos } from './ListaGastos';
import { PanelFijos } from './PanelFijos';

type Abierta = { hoja: 'gasto'; fijo?: GastoFijo } | { hoja: 'fijo'; fijo?: GastoFijo } | { hoja: 'detalle'; gasto: Gasto } | null;

const ICONO = { fijo: CalendarClock, variable: TrendingDown, otro: Wrench } as const;
const cuantos = (n: number) => `${n} ${n === 1 ? 'gasto' : 'gastos'}`;

function cifras(m: MesDeGastos): CifraResumen[] {
  const t = totalesDelMes(m);
  return [
    { titulo: 'Total del mes', valor: formatCurrency(t.total), detalle: t.sinClasificar ? `Incluye ${formatCurrency(t.sinClasificar)} sin clasificar` : 'Fijos, variables y otros', Icon: Receipt },
    ...TIPOS_GASTO.map((k) => ({ titulo: TEXTO_TIPO_GASTO[k].varios, valor: formatCurrency(t.porTipo[k].monto), detalle: cuantos(t.porTipo[k].cuantos), Icon: ICONO[k] })),
  ];
}

function Contenido({ g, m, abrir }: { g: Gastos; m: MesDeGastos; abrir: (a: Abierta) => void }) {
  const verDetalle = (gasto: Gasto) => abrir({ hoja: 'detalle', gasto });
  if (!m.veTodo) {
    return (
      <>
        {m.cuentas.length === 0 && g.esMesActual && <p className="rounded-tile bg-light px-3.5 py-2.5 text-sm text-dark ring-1 ring-line">Abra su turno de caja para registrar un gasto.</p>}
        <ListaGastos mes={m} onVer={verDetalle} />
      </>
    );
  }
  return (
    <>
      <TarjetasCifra etiqueta="Gastos del mes" cifras={cifras(m)} />
      {m.sueldosOcultos && <p className="text-xs text-muted">Los totales no incluyen sueldos.</p>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="xl:order-last">
          <PanelFijos fijos={m.fijos} administra={m.administra} onAgregar={() => abrir({ hoja: 'fijo' })}
            onPagar={(fijo) => abrir({ hoja: 'gasto', fijo })} onEditar={(fijo) => abrir({ hoja: 'fijo', fijo })} />
        </div>
        <ListaGastos mes={m} onVer={verDetalle} />
      </div>
    </>
  );
}

function Ventanas({ g, m, abierta, esDueno, onListo, onCerrar }: { g: Gastos; m: MesDeGastos; abierta: Abierta; esDueno: boolean; onListo: (texto: string) => void; onCerrar: () => void }) {
  if (!abierta) return null;
  const con = async (paso: Promise<boolean>, texto: string) => { const ok = await paso; if (ok) onListo(texto); return ok; };
  const comun = { enviando: g.enviando, error: g.errorEnvio, onCerrar };
  if (abierta.hoja === 'detalle') {
    return <HojaDetalleGasto {...comun} gasto={abierta.gasto} puedeAnular={esDueno} onAnular={(motivo) => con(g.anular(abierta.gasto.id, motivo), 'Gasto anulado.')} />;
  }
  const { fijo } = abierta;
  if (abierta.hoja === 'fijo') {
    return <HojaFijo {...comun} mes={m} fijo={fijo} onGuardar={(f) => con(g.guardarFijo(f, fijo?.id), 'Gasto fijo guardado.')}
      onQuitar={() => (fijo ? con(g.quitarFijo(fijo.id), 'Gasto fijo quitado.') : Promise.resolve(false))} />;
  }
  return <HojaGasto {...comun} mes={m} fijo={fijo} sinFondos={g.sinFondos} onCambio={g.limpiar} onGuardar={(f) => con(g.registrar(f, fijo), fijo ? 'Pago registrado.' : 'Gasto registrado.')} />;
}

// pagar: el gasto fijo que se eligió en el calendario o en la campana.
export function PantallaGastos({ companyId, esDueno, pagar }: { companyId: string; esDueno: boolean; pagar: string | null }) {
  const g = useGastos(companyId);
  const [elegida, setElegida] = useState<Abierta | undefined>(undefined);
  const [aviso, setAviso] = useState<string | null>(null);
  const m = g.data;
  const abrir = (a: Abierta) => { g.limpiar(); setElegida(a); };
  const pedido = m?.administra ? m.fijos.find((f) => f.id === pagar) : undefined;
  const abierta = elegida === undefined && pedido ? { hoja: 'gasto' as const, fijo: pedido } : elegida ?? null;
  const cargando = g.isLoading && !m;
  return (
    <div className="flex flex-col gap-4">
      <VolverConfiguracion />
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-xl font-semibold tracking-tight text-dark md:text-3xl">Gastos</h1>
        {m && m.cuentas.length > 0 && <Button onClick={() => abrir({ hoja: 'gasto' })} icon={<Plus size={17} aria-hidden />}>Registrar gasto</Button>}
        <div className="w-full sm:order-2 sm:w-auto"><ElegirMes mes={g.mes} esMesActual={g.esMesActual} onMover={g.mover} /></div>
      </header>
      {cargando && <EsqueletoLista />}
      {g.error && <EstadoErp tipo="error" titulo="No fue posible cargar los gastos" mensaje={g.error} onReintentar={g.recargar} />}
      {m && !g.error && <Contenido g={g} m={m} abrir={abrir} />}
      {m && <Ventanas g={g} m={m} abierta={abierta} esDueno={esDueno} onListo={setAviso} onCerrar={() => abrir(null)} />}
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </div>
  );
}
