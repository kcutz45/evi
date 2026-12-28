/**
 * PantallaClientes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Clientes: buscar por nombre o NIT, ver primero a
 *            quienes deben y crear un cliente nuevo (con o sin NIT).
 *
 * POR QUÉ EXISTE: Fase 5 (fiado). Solo pinta lo que le da
 *            hooks/useClientes.ts; cada tarjeta abre la cuenta del cliente.
 *
 * DEPENDE DE: CabeceraPantalla, EsqueletoLista, TarjetaCliente, Segmentado, lib/listaClientes,
 *             HojaDatosCliente, components/ui (Button, Input)
 * USADO EN:   app/(erp)/clientes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, Search, UserPlus, Users, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { sumarMontos } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { filtrarClientes, opcionesFiltro, type FiltroClientes } from '@/lib/listaClientes';
import { RUTA_INICIO } from '@/lib/routes';
import type { TipoPrecio } from '@/hooks/useTipoPrecio';
import type { CuentaCliente, FormaCliente } from '@/types/clientes';
import { BuscadorConFiltro } from '../BuscadorConFiltro';
import { CabeceraPantalla, type NumeroCabecera } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import { VacioErp } from '../VacioErp';
import { HojaDatosCliente } from './HojaDatosCliente';
import { COLUMNAS_CLIENTES, TarjetaCliente } from './TarjetaCliente';

interface PantallaClientesProps {
  clientes: CuentaCliente[];
  isLoading: boolean;
  error: string | null;
  texto: string;
  buscando: boolean;
  guardando: boolean;
  tipoPrecio: TipoPrecio;
  // Dirección de la foto por cliente; sin foto, sus iniciales.
  fotos: Record<string, string>;
  onBuscar: (texto: string) => void;
  onReintentar: () => void;
  onCrear: (f: FormaCliente) => Promise<string | null>;
  // La hoja de nuevo cliente la abre también ?nuevo=1 (la página lleva el estado).
  creando: boolean;
  onCreando: (abierta: boolean) => void;
  filtro: FiltroClientes;
  onFiltro: (f: FiltroClientes) => void;
}

const ID_LISTA = 'lista-clientes';
const NUEVO: FormaCliente = { nombre: '', nit: '', telefono: '', direccion: '' };

// Lo que se debe en total y lo vencido; tocarlos lleva a la lista (deudores primero).
function numeros(clientes: CuentaCliente[], irALista: () => void): NumeroCabecera[] {
  const debe = sumarMontos(clientes.map((c) => c.debe));
  const vencido = sumarMontos(clientes.map((c) => c.vencido));
  if (debe <= 0) return [];
  const lista: NumeroCabecera[] = [{ Icon: Wallet, valor: formatCurrency(debe), texto: 'Saldo por cobrar', onClick: irALista }];
  if (vencido > 0) lista.push({ Icon: AlertTriangle, valor: formatCurrency(vencido), texto: 'Saldo vencido', alerta: true, onClick: irALista });
  return lista;
}

const irALista = () => document.getElementById(ID_LISTA)?.focus();

function Contenido({ p }: { p: PantallaClientesProps }) {
  if (p.isLoading && p.clientes.length === 0) return <EsqueletoLista />;
  if (p.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
        <p className="font-semibold">{p.error}</p><Button variant="soft" onClick={p.onReintentar}>Reintentar</Button>
      </div>
    );
  }
  if (p.clientes.length === 0) {
    return (
      <VacioErp
        Icon={p.texto.trim() ? Search : Users}
        mensaje={p.texto.trim() ? 'No hay clientes con ese nombre o NIT.' : 'Todavía no hay clientes. Agregue al primero con solo su nombre.'}
      />
    );
  }
  const visibles = filtrarClientes(p.clientes, p.filtro);
  return (
    <div className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div aria-hidden className={cn('hidden border-b border-line bg-track/60 px-4 py-2.5 text-xs font-semibold text-muted', COLUMNAS_CLIENTES)}>
        <span>Cliente</span><span>Teléfono</span><span>Estado</span><span>Saldo por cobrar</span><span>Crédito disponible</span><span />
      </div>
      {visibles.length === 0 ? <VacioErp Icon={Users} mensaje="Ningún cliente en este filtro." /> : (
        <ul id={ID_LISTA} tabIndex={-1} aria-label="Clientes" className="divide-y divide-line outline-none">
          {visibles.map((c) => <TarjetaCliente key={c.id} cliente={c} foto={p.fotos[c.id]} />)}
        </ul>
      )}
    </div>
  );
}

export function PantallaClientes(p: PantallaClientesProps) {
  return (
    <div className="flex flex-col gap-3">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={Users} titulo="Clientes"
        frase="Saldos por cobrar y abonos." numeros={p.texto ? [] : numeros(p.clientes, irALista)}
        accion={<Button variant="primary" icon={<UserPlus size={16} aria-hidden />} onClick={() => p.onCreando(true)}>Nuevo cliente</Button>} />
      <BuscadorConFiltro etiqueta="Buscar cliente" placeholder="Nombre o NIT" texto={p.texto} onTexto={p.onBuscar}
        ayuda={p.buscando || (p.isLoading && p.clientes.length > 0) ? 'Buscando…' : undefined}
        filtro={p.filtro} opciones={p.error || p.clientes.length === 0 ? [] : opcionesFiltro(p.clientes)} onFiltro={p.onFiltro} />
      <Contenido p={p} />
      {p.creando && <HojaDatosCliente titulo="Nuevo cliente" inicial={NUEVO} enviando={p.guardando} tipoPrecio={p.tipoPrecio}
        onGuardar={p.onCrear} onCerrar={() => p.onCreando(false)} />}
    </div>
  );
}
