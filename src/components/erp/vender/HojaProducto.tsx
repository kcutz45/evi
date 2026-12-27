/**
 * HojaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente paso a paso para agregar productos al
 *            ticket: en 1 sabor hace Presentación → Tab → Cantidad →
 *            Enter; en varios sabores permite filtrar, recorrer con Tab
 *            y mezclar presentaciones en una bandeja antes de confirmar.
 *
 * POR QUÉ EXISTE: Equilibra PC (teclado numérico + Tab sin paradas de
 *            sobra) y POS táctil (botones ≥44px y toque = +1) sin perder
 *            sabores ni sobrescribir presentaciones ya elegidas.
 *
 * DEPENDE DE: Hoja, Button, PasoPresentacion, PasoCantidadUnica,
 *             TarjetaSabor, BandejaProducto, lib/bandejaProducto.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import type { VentanaAbierta } from '@/hooks/useVentanaProducto';
import { enPlural } from '@/lib/catalogo';
import {
  cambiarPresBandeja, claveBandeja, itemsDeBandeja, pedidosDeBandeja, subtotalDeBandeja, unidadesEnOtrasPres, type MapaBandeja,
} from '@/lib/bandejaProducto';
import { cobroPrevisto } from '@/lib/cobroPrevisto';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Presentacion, ProductoMadre } from '@/lib/madreSchemas';
import type { Pedido } from '@/lib/ticketMadre';
import { BandejaProducto } from './BandejaProducto';
import { BuscadorSabores } from './BuscadorSabores';
import { PasoCantidadUnica } from './PasoCantidadUnica';
import { PasoPresentacion } from './PasoPresentacion';
import { TarjetaSabor } from './TarjetaSabor';

interface HojaProductoProps {
  abierta: VentanaAbierta;
  disponible: (varianteId: string) => number;
  onAgregar: (pedidos: Pedido[]) => string | null;
  onCerrar: () => void;
}

const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function presInicial(a: VentanaAbierta): string {
  const p = a.producto;
  return (p.presentaciones.find((x) => x.id === a.presentacionId) ?? p.presentaciones.find((x) => x.id === p.habitual)
    ?? [...p.presentaciones].sort((x, y) => x.factor - y.factor)[0])?.id ?? '';
}

function bandejaInicial(a: VentanaAbierta, presId: string): MapaBandeja {
  if (!a.cantidadInicial || a.cantidadInicial <= 0) return {};
  if (!a.varianteId) return {};
  return { [claveBandeja(presId, a.varianteId)]: a.cantidadInicial };
}

function PasoSabores({ p, pres, visibles, bandeja, filtro, disponible, primerInput, onFiltro, onEnterFiltro, onCambiar }: {
  p: ProductoMadre; pres: Presentacion | undefined; visibles: ProductoMadre['variantes']; bandeja: MapaBandeja;
  filtro: string; disponible: (id: string) => number; primerInput: (el: HTMLInputElement | null) => void;
  onFiltro: (t: string) => void; onEnterFiltro: () => void; onCambiar: (varianteId: string, n: number) => void;
}) {
  const titulo = p.presentaciones.length > 1 ? '2. Seleccione sabores (Tab recorre números · toque suma +1)' : 'Seleccione sabores (Tab recorre números · toque suma +1)';
  const factor = pres?.factor ?? 1;
  return (
    <section className="flex flex-col gap-2.5">
      <p className="text-xs font-medium text-muted">{titulo}</p>
      {p.variantes.length > 4 && (
        <BuscadorSabores valor={filtro} etiqueta="Filtrar sabor" hayResultados={visibles.length > 0}
          onCambiar={onFiltro} onEnterResultado={onEnterFiltro} />
      )}
      <ul className="grid grid-cols-2 gap-2 p-0.5 sm:grid-cols-3 lg:grid-cols-4">
        {visibles.map((v, idx) => {
          const clave = claveBandeja(pres?.id ?? '', v.id);
          const libreUnid = Math.max(0, disponible(v.id) - unidadesEnOtrasPres(p, bandeja, v.id, pres?.id ?? ''));
          const alcanzan = Math.floor(libreUnid / factor);
          return (
            <TarjetaSabor key={v.id} id={`sabor-${v.id}`} nombre={v.nombre}
              detalle={alcanzan > 0 ? `Hay ${alcanzan.toLocaleString('en-US')}` : 'Sin existencia'}
              cantidad={bandeja[clave] ?? 0} maximo={alcanzan} sinStock={alcanzan <= 0}
              inputRef={idx === 0 ? primerInput : undefined} onCambiar={(n) => onCambiar(v.id, n)} />
          );
        })}
      </ul>
      {visibles.length === 0 && <p className="py-4 text-center text-xs text-muted">Ningún sabor coincide con «{filtro}».</p>}
    </section>
  );
}

function PieAccion({ textoBoton, nota, deshabilitado, onCerrar }: {
  textoBoton: string; nota: string; deshabilitado: boolean; onCerrar: () => void;
}) {
  return (
    <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
      <span className="tabular text-xs font-medium text-muted">{nota}</span>
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={deshabilitado}>{textoBoton}</Button>
      </div>
    </div>
  );
}

function HojaUnSabor({ abierta, disponible, onAgregar, onCerrar }: HojaProductoProps) {
  const p = abierta.producto;
  const v = p.variantes[0];
  const [marcada, setMarcada] = useState(() => presInicial(abierta));
  const pres = p.presentaciones.find((x) => x.id === marcada);
  const maxActual = v && pres ? Math.floor(disponible(v.id) / pres.factor) : 0;
  const [cantidad, setCantidad] = useState(() => Math.min(Math.max(0, maxActual), Math.max(1, abierta.cantidadInicial ?? 1)));
  const [error, setError] = useState<string | null>(null);

  const cambiarPres = (id: string) => {
    setMarcada(id);
    setError(null);
    const nueva = p.presentaciones.find((x) => x.id === id);
    const nuevoMax = v && nueva ? Math.floor(disponible(v.id) / nueva.factor) : 0;
    setCantidad((actual) => (actual <= 0 ? Math.min(1, nuevoMax) : Math.min(actual, nuevoMax)));
  };

  // El campo vive en PasoCantidadUnica; al enfocarlo se selecciona el número para escribir encima.
  const irACantidad = () => window.setTimeout(() => document.getElementById('cantidad-unica-pos')?.focus());
  const previsto = cobroPrevisto(p, { varianteId: v?.id ?? '', presentacionId: marcada, cantidad });
  const subtotal = previsto.total !== null ? formatCurrency(previsto.total) : null;
  const etiqueta = `${cantidad} ${pres ? enPlural(cantidad, pres.nombre).toLowerCase() : ''}${subtotal ? ` · ${subtotal}` : ''}`;
  const agregar = () => {
    if (!v || cantidad <= 0) return setError(maxActual <= 0 ? 'No hay existencia en esta presentación.' : 'Ingrese cuántas desea agregar.');
    setError(onAgregar([{ varianteId: v.id, presentacionId: marcada, cantidad }]));
  };

  return (
    <Hoja tamano="medio" titulo={p.nombre} subtitulo="Seleccione la presentación y la cantidad." onCerrar={onCerrar} onEnviar={agregar}>
      {p.presentaciones.length > 1 && <PasoPresentacion producto={p} marcada={marcada} autoEnfocar onMarcar={cambiarPres} onSiguiente={irACantidad} />}
      <PasoCantidadUnica producto={p} pres={pres} cantidad={cantidad} maximo={maxActual} previsto={previsto}
        autoEnfocar={p.presentaciones.length <= 1} onCambiar={(n) => { setError(null); setCantidad(n); }} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">{error}</p>}
      <PieAccion textoBoton={`Agregar ${etiqueta}`} nota={cantidad > 0 ? `Lleva ${etiqueta}` : 'Indique una cantidad mayor a 0'}
        deshabilitado={cantidad <= 0 || maxActual <= 0} onCerrar={onCerrar} />
    </Hoja>
  );
}

function filtrarSabores(p: ProductoMadre, varianteInicial: string | null, filtro: string) {
  const ordenados = [...p.variantes].sort((a, b) => Number(b.id === varianteInicial) - Number(a.id === varianteInicial));
  const q = normal(filtro.trim());
  return q ? ordenados.filter((v) => normal(v.nombre).includes(q)) : ordenados;
}

function HojaMultiSabor({ abierta, disponible, onAgregar, onCerrar }: HojaProductoProps) {
  const p = abierta.producto;
  const [marcada, setMarcada] = useState(() => presInicial(abierta));
  const [bandeja, setBandeja] = useState<MapaBandeja>(() => bandejaInicial(abierta, presInicial(abierta)));
  const [filtro, setFiltro] = useState('');
  const [error, setError] = useState<string | null>(null);
  const primerSabor = useRef<HTMLInputElement | null>(null);
  const pres = p.presentaciones.find((x) => x.id === marcada);
  const visibles = filtrarSabores(p, abierta.varianteId, filtro);
  const items = itemsDeBandeja(p, bandeja);
  const subtotal = subtotalDeBandeja(items);
  const totalCant = items.reduce((a, it) => a + it.cantidad, 0);
  const cambiarSabor = (varianteId: string, n: number) => { setError(null); setBandeja((prev) => ({ ...prev, [claveBandeja(marcada, varianteId)]: n })); };
  const cambiarTodoA = (presId: string) => {
    const res = cambiarPresBandeja(p, bandeja, presId, disponible);
    setMarcada(presId);
    setBandeja(res.bandeja);
    setError(res.ajustados.length > 0 ? `Se ajustaron o quitaron por existencia insuficiente: ${res.ajustados.join(', ')}.` : null);
  };
  const agregar = () => setError(items.length === 0 ? 'Seleccione al menos un sabor antes de agregar.' : onAgregar(pedidosDeBandeja(items)));
  const precioTexto = subtotal !== null ? ` · ${formatCurrency(subtotal)}` : '';

  return (
    <Hoja amplia titulo={p.nombre} subtitulo="Puede mezclar presentaciones y sabores antes de bajar al ticket." onCerrar={onCerrar} onEnviar={agregar}>
      {p.presentaciones.length > 1 && <PasoPresentacion producto={p} marcada={marcada} autoEnfocar onMarcar={(id) => { setMarcada(id); setError(null); }}
        onSiguiente={() => window.setTimeout(() => primerSabor.current?.focus())} />}
      <PasoSabores p={p} pres={pres} visibles={visibles} bandeja={bandeja} filtro={filtro} disponible={disponible}
        primerInput={(el) => { primerSabor.current = el; }} onFiltro={setFiltro}
        onEnterFiltro={() => primerSabor.current?.focus()} onCambiar={cambiarSabor} />
      <BandejaProducto items={items} presentaciones={p.presentaciones} onCambiarTodoA={cambiarTodoA}
        onQuitar={(clave) => setBandeja((prev) => ({ ...prev, [clave]: 0 }))} onLimpiar={() => setBandeja({})} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">{error}</p>}
      <PieAccion textoBoton={items.length > 0 ? `Agregar al ticket${precioTexto}` : 'Agregar al ticket'}
        nota={items.length > 0 ? `${totalCant} seleccionado${totalCant === 1 ? '' : 's'}${precioTexto} · Enter agrega` : 'Seleccione uno o más sabores'}
        deshabilitado={items.length === 0} onCerrar={onCerrar} />
    </Hoja>
  );
}

export function HojaProducto(props: HojaProductoProps) {
  return props.abierta.producto.variantes.length <= 1
    ? <HojaUnSabor {...props} />
    : <HojaMultiSabor {...props} />;
}
