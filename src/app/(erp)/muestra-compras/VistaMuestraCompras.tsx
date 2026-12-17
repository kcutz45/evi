/**
 * VistaMuestraCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Banco visual temporal (/muestra-compras) para revisar los
 *            rediseños de «Nueva compra», «En ruta» y «Recomendación de
 *            compras» con escenarios vacío, 1 producto, 40 productos,
 *            carga y error sin conectar a Supabase.
 *
 * POR QUÉ EXISTE: Puntos 68, 69 y 70 de docs/ANTIGRAVITY_TAREAS.md.
 *
 * DEPENDE DE: components/erp/Segmentado.tsx,
 *             components/erp/compras/{nuevaCompra,enRuta,recomendacion}/*,
 *             app/(erp)/muestra-compras/datosMuestra*.ts
 * USADO EN:   app/(erp)/muestra-compras/page.tsx
 * ---------------------------------------------------------------
 */
// TEMPORAL: la borra Claude al revisar la duodécima ronda
'use client';

import { useState } from 'react';
import { Segmentado } from '@/components/erp/Segmentado';
import { PantallaEnRutaMuestra } from '@/components/erp/compras/enRuta/PantallaEnRutaMuestra';
import { PasoDestinoCompra } from '@/components/erp/compras/nuevaCompra/PasoDestinoCompra';
import { PasoTipoCompra } from '@/components/erp/compras/nuevaCompra/PasoTipoCompra';
import { ResumenNuevaCompra } from '@/components/erp/compras/nuevaCompra/ResumenNuevaCompra';
import { PantallaRecomendacionMuestra } from '@/components/erp/compras/recomendacion/PantallaRecomendacionMuestra';
import type { FormaPagoPrevista, TipoCompraNueva } from '@/lib/nuevaCompra';
import { BASE_NUEVA_COMPRA, COMPRAS_EN_RUTA_40, HOY_MUESTRA, UBICACIONES_MUESTRA } from './datosMuestra';
import { RECOMENDADOS_40 } from './datosMuestraRecomendacion';

type Pantalla = 'nueva' | 'ruta' | 'recomendacion';
type Escenario = 'uno' | 'cuarenta' | 'vacio' | 'carga' | 'error';

const PANTALLAS: { valor: Pantalla; texto: string }[] = [
  { valor: 'nueva', texto: 'Nueva compra' },
  { valor: 'ruta', texto: 'En ruta' },
  { valor: 'recomendacion', texto: 'Recomendación' },
];

const ESCENARIOS: { valor: Escenario; texto: string }[] = [
  { valor: 'uno', texto: '1 producto' },
  { valor: 'cuarenta', texto: '40 / estrés' },
  { valor: 'vacio', texto: 'Vacío' },
  { valor: 'carga', texto: 'Carga' },
  { valor: 'error', texto: 'Error' },
];

const nada = () => undefined;

const DESTINO_DEFECTO = { id: 'tienda-1', nombre: 'Tienda Central', vendible: true, tipo: 'tienda' };

function BloqueNuevaCompra({ escenario }: { escenario: Escenario }) {
  const [tipo, setTipo] = useState<TipoCompraNueva>('en_sitio');
  const [destinoId, setDestinoId] = useState(DESTINO_DEFECTO.id);
  const [fecha, setFecha] = useState('2026-12-19');
  const [pago, setPago] = useState<FormaPagoPrevista>('contado');
  const dest = UBICACIONES_MUESTRA.find((u) => u.id === destinoId) ?? DESTINO_DEFECTO;
  const lineas = escenario === 'cuarenta' ? BASE_NUEVA_COMPRA.lineas : BASE_NUEVA_COMPRA.lineas.slice(1);
  const total = lineas.reduce((s, l) => s + l.subtotal, 0);

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-card bg-surface p-5 ring-1 ring-line">
        <PasoTipoCompra tipo={tipo} onTipo={setTipo} />
      </section>
      <section className="rounded-card bg-surface p-5 ring-1 ring-line">
        <PasoDestinoCompra tipo={tipo} ubicaciones={UBICACIONES_MUESTRA} destinoId={destinoId}
          llega={fecha} onDestino={setDestinoId} onLlega={setFecha} />
      </section>
      <section className="rounded-card bg-surface p-5 ring-1 ring-line">
        <ResumenNuevaCompra
          datos={{
            ...BASE_NUEVA_COMPRA,
            tipo,
            destinoId: dest.id,
            destinoNombre: dest.nombre,
            destinoVendible: dest.vendible,
            fechaLlegada: fecha,
            lineas,
            total,
            formaPagoPrevista: pago,
          }}
          onFormaPago={setPago}
        />
      </section>
    </div>
  );
}

function BloqueEnRuta({ escenario }: { escenario: Escenario }) {
  const compras = escenario === 'cuarenta' ? COMPRAS_EN_RUTA_40 : escenario === 'uno' ? COMPRAS_EN_RUTA_40.slice(0, 1) : [];
  return (
    <PantallaEnRutaMuestra
      compras={compras}
      hoy={HOY_MUESTRA}
      isLoading={escenario === 'carga'}
      error={escenario === 'error' ? 'No pudimos consultar los pedidos y compras en ruta.' : null}
      onRecibir={nada}
      onReintentar={nada}
    />
  );
}

function BloqueRecomendacion({ escenario }: { escenario: Escenario }) {
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [excluidos, setExcluidos] = useState<Set<string>>(() => new Set());
  const items = escenario === 'cuarenta' ? RECOMENDADOS_40 : escenario === 'uno' ? RECOMENDADOS_40.slice(0, 1) : [];
  const cambiarCantidad = (id: string, val: number) => setCantidades((c) => ({ ...c, [id]: val }));
  const quitar = (id: string) => setExcluidos((s) => new Set([...s, id]));

  return (
    <PantallaRecomendacionMuestra
      items={items}
      cantidades={cantidades}
      excluidos={excluidos}
      isLoading={escenario === 'carga'}
      error={escenario === 'error' ? 'No pudimos calcular la recomendación de compras.' : null}
      onCantidad={cambiarCantidad}
      onQuitar={quitar}
      onArmarPedido={nada}
      onComprarAhora={nada}
      onReintentar={nada}
    />
  );
}

export function VistaMuestraCompras() {
  const [pantalla, setPantalla] = useState<Pantalla>('nueva');
  const [escenario, setEscenario] = useState<Escenario>('uno');

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-card bg-surface p-3.5 shadow-card ring-1 ring-line">
        <p className="text-xs font-medium text-muted">
          Muestra visual de Compras (sin datos reales ni Supabase · borrar al integrar)
        </p>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <Segmentado etiqueta="Pantalla" valor={pantalla} onCambiar={setPantalla} opciones={PANTALLAS} />
          <Segmentado etiqueta="Escenario" valor={escenario} onCambiar={setEscenario} opciones={ESCENARIOS} />
        </div>
      </div>
      {pantalla === 'nueva' && <BloqueNuevaCompra escenario={escenario} />}
      {pantalla === 'ruta' && <BloqueEnRuta escenario={escenario} />}
      {pantalla === 'recomendacion' && <BloqueRecomendacion escenario={escenario} />}
    </div>
  );
}
