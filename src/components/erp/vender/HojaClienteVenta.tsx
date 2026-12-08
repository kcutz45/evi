/**
 * HojaClienteVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente (F8 o solicitud automática en el 1.er
 *            producto) para elegir un cliente por NIT o nombre, confirmar
 *            Consumidor final con 1 Enter o registrar un cliente nuevo.
 *
 * POR QUÉ EXISTE: Parte D (docs/ERP_VENTAS.md §2). Hace imposible
 *            olvidar pedir el NIT del cliente sin frenar la caja: Enter
 *            vacío sigue como CF, Enter con 1 resultado lo elige, y Enter
 *            sin coincidencias abre el alta rápida con el NIT prellenado.
 *
 * DEPENDE DE: components/ui/Hoja, Button, Input, hooks/useClientesVenta,
 *             lib/clientesVenta.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Loader2, Search, UserPlus, Users, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useClientesVenta } from '@/hooks/useClientesVenta';
import { borradorDesdeBusqueda, esConsumidorFinal, type FormaClienteRapido } from '@/lib/clientesVenta';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import type { ClienteVenta } from '@/types/ventas';

interface HojaClienteVentaProps {
  companyId: string;
  actual: ClienteVenta | null;
  empezarCreando?: boolean;
  esSolicitudInicial?: boolean;
  onElegir: (cliente: ClienteVenta | null) => void;
  onCerrar: () => void;
}

function FormularioRapido({ forma, guardando, onForma, onVolver }: {
  forma: FormaClienteRapido; guardando: boolean; onForma: (f: FormaClienteRapido) => void; onVolver: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Input label="NIT (opcional, sin guiones)" placeholder="Vacío = CF" value={forma.nit} autoFocus={tieneMouse()}
        onChange={(e) => onForma({ ...forma, nit: e.target.value })} />
      <Input label="Nombre o razón social" placeholder="Ej. Juan Pérez" value={forma.nombre}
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

function OpcionCliente({ titulo, subtitulo, activo, icono, onClick }: {
  titulo: string; subtitulo: string; activo: boolean; icono?: React.ReactNode; onClick: () => void;
}) {
  return (
    <li>
      <button type="button" onClick={onClick}
        className={cn(
          'flex min-h-[48px] w-full items-center justify-between gap-3 rounded-tile px-3 py-2 text-left ring-1 transition-colors',
          activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-dark ring-line hover:bg-track',
        )}>
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {icono}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{titulo}</span>
            <span className="block truncate font-mono text-xs opacity-75">{subtitulo}</span>
          </span>
        </span>
        {activo && <Check size={16} aria-hidden />}
      </button>
    </li>
  );
}

function VistaBuscar({ texto, buscando, lista, actual, onTexto, onEnterCampo, onElegir, onNuevo, onCerrar }: {
  texto: string; buscando: boolean; lista: ClienteVenta[]; actual: ClienteVenta | null;
  onTexto: (t: string) => void; onEnterCampo: () => void;
  onElegir: (c: ClienteVenta | null) => void; onNuevo: () => void; onCerrar: () => void;
}) {
  // Fuera solo el «Consumidor final» genérico: los clientes sin NIT sí se eligen (fiado, 38).
  const sinCf = lista.filter((c) => !esConsumidorFinal(c));
  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') { e.preventDefault(); onEnterCampo(); } };
  return (
    <>
      <label className="flex h-11 w-full items-center gap-2.5 rounded-tile bg-light px-3.5 ring-1 ring-fuerte/25 focus-within:ring-2 focus-within:ring-fuerte">
        <Search size={17} className="flex-none text-dark/70" aria-hidden />
        <input value={texto} onChange={(e) => onTexto(e.target.value)} onKeyDown={alTeclear} autoFocus={tieneMouse()}
          placeholder="Escribí NIT o nombre · Enter vacío = Consumidor final" aria-label="Buscar cliente por NIT o nombre"
          className="min-w-0 flex-1 bg-transparent text-sm text-dark outline-none placeholder:text-muted" />
        {buscando ? <Loader2 size={15} className="animate-spin text-muted" aria-hidden /> : texto && (
          <button type="button" tabIndex={-1} aria-label="Limpiar búsqueda" onClick={() => onTexto('')}
            className="grid size-6 place-items-center rounded text-muted hover:bg-track hover:text-dark"><X size={14} aria-hidden /></button>
        )}
      </label>
      <ul className="flex flex-col gap-1.5 p-0.5">
        <OpcionCliente titulo="Consumidor final (Enter)" subtitulo="NIT CF · seguir sin datos" activo={esConsumidorFinal(actual)}
          icono={<Users size={16} aria-hidden />} onClick={() => onElegir(null)} />
        {sinCf.map((c) => (
          <OpcionCliente key={c.id} titulo={c.nombre} subtitulo={`${c.nit.toUpperCase() === 'CF' ? 'Sin NIT' : `NIT ${c.nit}`}${c.telefono ? ` · ${c.telefono}` : ''}`}
            activo={actual?.id === c.id} onClick={() => onElegir(c)} />
        ))}
        {!buscando && sinCf.length === 0 && texto.trim().length > 0 && (
          <li className="flex flex-col items-center gap-2 rounded-tile bg-light px-4 py-4 text-center ring-1 ring-line">
            <p className="text-xs text-muted">No existe «{texto.trim()}». Presioná Enter o tocá abajo para registrarlo.</p>
            <Button variant="soft" icon={<UserPlus size={14} aria-hidden />} onClick={onNuevo}>Registrar «{texto.trim()}»</Button>
          </li>
        )}
      </ul>
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex items-center justify-between gap-2 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button variant="soft" icon={<UserPlus size={15} aria-hidden />} onClick={onNuevo}>Nuevo cliente</Button>
        <Button variant="ghost" onClick={onCerrar}>Cerrar</Button>
      </div>
    </>
  );
}

function resolverEnterCliente(
  lista: ClienteVenta[],
  elegir: (cliente: ClienteVenta | null) => void,
  abrirNuevo: () => void,
) {
  const sinCf = lista.filter((x) => !esConsumidorFinal(x));
  if (sinCf.length === 1 && sinCf[0]) { elegir(sinCf[0]); return; }
  if (sinCf.length === 0) abrirNuevo();
}

export function HojaClienteVenta({ companyId, actual, empezarCreando = false, esSolicitudInicial = false, onElegir, onCerrar }: HojaClienteVentaProps) {
  const c = useClientesVenta(companyId);
  const [creando, setCreando] = useState(empezarCreando);
  const [forma, setForma] = useState<FormaClienteRapido>({ nit: '', nombre: '', telefono: '' });
  const abrirNuevo = () => { c.limpiarError(); setForma(borradorDesdeBusqueda(c.texto)); setCreando(true); };
  const elegir = (cliente: ClienteVenta | null) => { onElegir(cliente); onCerrar(); };
  const guardarNuevo = async () => { const creado = await c.crear(forma); if (creado) elegir(creado); };
  const alEnterCampo = async () => {
    const q = c.texto.trim();
    if (!q) return elegir(null);
    const fuente = q !== c.consultaCargada || c.buscando ? await c.buscarAhora(q) : c.lista;
    if (fuente) resolverEnterCliente(fuente, elegir, abrirNuevo);
  };
  const cerrarConfirmando = () => { if (esSolicitudInicial) onElegir(actual); onCerrar(); };
  const titulo = creando ? 'Nuevo cliente' : esSolicitudInicial ? '¿A nombre de quién va esta venta?' : 'Cliente de la venta';
  const subtitulo = creando ? 'Nombre y, si lo da, su NIT; queda guardado para futuras ventas.' : 'Buscá por NIT o nombre, o presioná Enter para seguir como Consumidor final.';

  return (
    <Hoja titulo={titulo} subtitulo={subtitulo} onCerrar={cerrarConfirmando} onEnviar={creando ? () => void guardarNuevo() : undefined}>
      {creando ? (
        <FormularioRapido forma={forma} guardando={c.guardando} onForma={(f) => { c.limpiarError(); setForma(f); }} onVolver={() => { c.limpiarError(); setCreando(false); }} />
      ) : (
        <VistaBuscar texto={c.texto} buscando={c.buscando} lista={c.lista} actual={actual}
          onTexto={c.setTexto} onEnterCampo={() => void alEnterCampo()} onElegir={elegir} onNuevo={abrirNuevo} onCerrar={cerrarConfirmando} />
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
