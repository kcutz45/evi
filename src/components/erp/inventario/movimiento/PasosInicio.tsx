/**
 * PasosInicio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los tres primeros pasos del asistente: ¿qué pasó?
 *            (merma, ajuste, traslado), ¿por qué? y ¿dónde?
 *
 * POR QUÉ EXISTE: Elegir el motivo leyendo qué significa evita anotar
 *            "Robo" para algo que se mojó. En "dónde" se ve cuántos
 *            productos hay en cada lugar para no equivocarse de lugar.
 *
 * USADO EN:   components/erp/inventario/movimiento/AsistenteMovimiento.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, Calculator, Store, Trash2, Warehouse } from 'lucide-react';
import type { FormaMovimiento } from '@/hooks/useMovimientoInventario';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { MOTIVOS, QUE_PASO } from '@/lib/guiaMovimiento';
import type { DatosInventario, TipoMovimiento } from '@/types/inventario';
import { CAMPO } from '../CampoFila';
import { TarjetaOpcion } from './TarjetaOpcion';

const ICONO = { merma: Trash2, ajuste: Calculator, traslado: ArrowLeftRight };
const GRUPO = 'grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3';

function Titulo({ titulo, ayuda }: { titulo: string; ayuda: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-semibold">{titulo}</h2>
      <p className="text-sm font-normal text-muted">{ayuda}</p>
    </div>
  );
}

export function PasoQuePaso({ forma, tipos }: { forma: FormaMovimiento; tipos: TipoMovimiento[] }) {
  return (
    <section>
      <Titulo titulo="¿Qué pasó?" ayuda="Elegí lo que más se parece. Todo queda anotado en el Kardex del producto." />
      <div role="radiogroup" aria-label="Qué pasó" className="grid grid-cols-1 gap-2">
        {tipos.map((t) => (
          <TarjetaOpcion key={t} Icon={ICONO[t]} titulo={QUE_PASO[t].nombre} ayuda={QUE_PASO[t].ayuda} ejemplo={QUE_PASO[t].ejemplo}
            elegida={forma.tipo === t && forma.hecho > 0} onElegir={() => forma.elegirTipo(t)} />
        ))}
      </div>
    </section>
  );
}

export function PasoPorQue({ forma }: { forma: FormaMovimiento }) {
  if (forma.tipo === 'traslado') return null;
  const { motivo, setMotivo } = forma;
  const otro = motivo.opcion === 'Otro';
  return (
    <section className="flex flex-col gap-4">
      <Titulo titulo="¿Por qué?" ayuda="Así sabés después qué se pierde más y por qué." />
      <div role="radiogroup" aria-label="Por qué" className={GRUPO}>
        {MOTIVOS[forma.tipo].map((m) => (
          <TarjetaOpcion key={m.nombre} titulo={m.nombre} ayuda={m.ayuda} elegida={motivo.opcion === m.nombre}
            onElegir={() => setMotivo({ ...motivo, opcion: m.nombre })} />
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">{otro ? 'Contá qué pasó' : 'Detalle (opcional)'}</span>
        <input value={motivo.detalle} onChange={(e) => setMotivo({ ...motivo, detalle: e.target.value })} className={CAMPO}
          placeholder={otro ? 'Ej. se lo llevó el proveedor para cambio' : 'Ej. se mojaron con una gaseosa que se reventó'} />
      </label>
    </section>
  );
}

function Lugares({ etiqueta, forma, datos, elegida, excepto, onElegir }: {
  etiqueta: string; forma: FormaMovimiento; datos: DatosInventario; elegida: string; excepto?: string; onElegir: (id: string) => void;
}) {
  const conExistencia = (id: string) => datos.existencias.filter((e) => (e.porUbicacion[id] ?? 0) > 0).length;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold">{etiqueta}</p>
      <div role="radiogroup" aria-label={etiqueta} className={cn(GRUPO, forma.tipo === 'traslado' && 'sm:grid-cols-2')}>
        {datos.ubicaciones.map((u) => (
          <TarjetaOpcion key={u.id} Icon={u.vendible ? Store : Warehouse} titulo={u.nombre} elegida={elegida === u.id}
            disabled={u.id === excepto} onElegir={() => onElegir(u.id)}
            ayuda={`${u.vendible ? 'Aquí se vende' : 'Guardado'} · ${conExistencia(u.id)} ${enPlural(conExistencia(u.id), 'producto')} con existencia`} />
        ))}
      </div>
    </div>
  );
}

export function PasoDonde({ forma, datos }: { forma: FormaMovimiento; datos: DatosInventario }) {
  const traslado = forma.tipo === 'traslado';
  return (
    <section className="flex flex-col gap-5">
      <Titulo titulo="¿Dónde?" ayuda={traslado ? 'De dónde sale y a dónde va la mercadería.' : 'Dónde está la mercadería que vas a corregir.'} />
      <Lugares etiqueta={traslado ? 'Sale de' : 'Está en'} forma={forma} datos={datos} elegida={forma.origen} onElegir={forma.elegirOrigen} />
      {traslado && (
        <Lugares etiqueta="Va a" forma={forma} datos={datos} elegida={forma.destino} excepto={forma.origen} onElegir={forma.setDestino} />
      )}
    </section>
  );
}
