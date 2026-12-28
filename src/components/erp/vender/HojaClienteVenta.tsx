/**
 * HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana (F8, o desde el cobro) para elegir un cliente por
 *            NIT o nombre, seguir como Consumidor final o registrar uno nuevo.
 *
 * POR QUÉ EXISTE: Parte D (docs/ERP_VENTAS.md §2). Ya no salta sola al
 *            agregar el primer producto: interrumpía (cliente, 27-dic-2026) y
 *            el cobro muestra a nombre de quién va. Enter
 *            vacío sigue como CF, Enter con texto elige el resultado
 *            marcado (↑ ↓ lo mueven), y Enter sin coincidencias abre el
 *            alta rápida con el NIT prellenado.
 *
 * DEPENDE DE: components/ui/Hoja, Button, Input, hooks/useClientesVenta, BuscarClienteVenta,
 *             lib/clientesVenta.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useClientesVenta } from '@/hooks/useClientesVenta';
import { borradorDesdeBusqueda, type FormaClienteRapido } from '@/lib/clientesVenta';
import { tieneMouse } from '@/lib/dispositivo';
import type { ClienteVenta } from '@/types/ventas';
import { CampoNit } from '../clientes/CampoNit';
import { BuscarClienteVenta, opcionesCliente, type OpcionBuscar } from './BuscarClienteVenta';

interface HojaClienteVentaProps {
  companyId: string;
  actual: ClienteVenta | null;
  onElegir: (cliente: ClienteVenta | null) => void;
  onCerrar: () => void;
}

function FormularioRapido({ forma, guardando, onForma, onVolver }: {
  forma: FormaClienteRapido; guardando: boolean; onForma: (f: FormaClienteRapido) => void; onVolver: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <CampoNit valor={forma.nit} onCambiar={(nit) => onForma({ ...forma, nit })} />
      <Input label="Nombre o razón social" placeholder="Ej. Juan Pérez" value={forma.nombre} autoFocus={tieneMouse()}
        onChange={(e) => onForma({ ...forma, nombre: e.target.value })} />
      <Input label="Teléfono (opcional)" placeholder="Ej. 5512-3456" value={forma.telefono}
        onChange={(e) => onForma({ ...forma, telefono: e.target.value })} />
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex items-center justify-between gap-2 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button variant="ghost" onClick={onVolver} disabled={guardando}>Volver a buscar</Button>
        <Button type="submit" variant="primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar y usar cliente'}</Button>
      </div>
    </div>
  );
}

// Enter con texto: lo marcado. Sin clientes que coincidan, abre el alta rápida con el texto.
function resolverEnterCliente(
  opciones: OpcionBuscar[],
  cursor: number,
  elegir: (cliente: ClienteVenta | null) => void,
  abrirNuevo: () => void,
) {
  if (opciones.every((o) => o === null)) { abrirNuevo(); return; }
  elegir(opciones[Math.min(cursor, opciones.length - 1)] ?? null);
}

export function HojaClienteVenta({ companyId, actual, onElegir, onCerrar }: HojaClienteVentaProps) {
  const c = useClientesVenta(companyId);
  const [creando, setCreando] = useState(false);
  const [cursor, setCursor] = useState(0);
  const opciones = opcionesCliente(c.lista, c.texto);
  const cambiarTexto = (t: string) => { setCursor(0); c.setTexto(t); };
  const [forma, setForma] = useState<FormaClienteRapido>({ nit: '', nombre: '', telefono: '' });
  const abrirNuevo = () => { c.limpiarError(); setForma(borradorDesdeBusqueda(c.texto)); setCreando(true); };
  const elegir = (cliente: ClienteVenta | null) => { onElegir(cliente); onCerrar(); };
  const guardarNuevo = async () => { const creado = await c.crear(forma); if (creado) elegir(creado); };
  const alEnterCampo = async () => {
    const q = c.texto.trim();
    if (!q) return elegir(opciones[cursor] ?? null);
    const vieja = q !== c.consultaCargada || c.buscando;
    const fuente = vieja ? await c.buscarAhora(q) : c.lista;
    // Si la lista cambió con el Enter, el cursor ya no apunta a lo que se veía: la primera.
    if (fuente) resolverEnterCliente(opcionesCliente(fuente, q), vieja ? 0 : cursor, elegir, abrirNuevo);
  };
  const titulo = creando ? 'Nuevo cliente' : '¿A nombre de quién va la venta?';
  const subtitulo = creando ? 'Nombre y, si lo da, su NIT; queda guardado para futuras ventas.' : 'Busque por NIT o nombre. Sin datos, sale como Consumidor final.';

  return (
    <Hoja titulo={titulo} subtitulo={subtitulo} onCerrar={onCerrar} onEnviar={creando ? () => void guardarNuevo() : undefined}>
      {creando ? (
        <FormularioRapido forma={forma} guardando={c.guardando} onForma={(f) => { c.limpiarError(); setForma(f); }} onVolver={() => { c.limpiarError(); setCreando(false); }} />
      ) : (
        <BuscarClienteVenta texto={c.texto} buscando={c.buscando} opciones={opciones} cursor={cursor} actual={actual}
          onTexto={cambiarTexto} onCursor={setCursor} onEnterCampo={() => void alEnterCampo()}
          onElegir={elegir} onNuevo={abrirNuevo} onCerrar={onCerrar} />
      )}
      {c.error && (
        <p role="alert" className="flex items-center justify-between gap-2 rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
          <span>{c.error}</span>
          {!creando && <button type="button" onClick={c.recargar} className="underline">Reintentar</button>}
        </p>
      )}
    </Hoja>
  );
}
