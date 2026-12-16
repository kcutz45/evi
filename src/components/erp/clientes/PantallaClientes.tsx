/**
 * PantallaClientes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Clientes: buscar por nombre o NIT, ver primero a
 *            quienes deben y crear un cliente nuevo (con o sin NIT).
 *
 * POR QUÉ EXISTE: Fase 5 (fiado). Solo pinta lo que le da
 *            hooks/useClientes.ts; cada tarjeta abre la cuenta del cliente.
 *
 * DEPENDE DE: CabeceraPantalla, EsqueletoLista, TarjetaCliente,
 *             HojaDatosCliente, components/ui (Button, Input)
 * USADO EN:   app/(erp)/clientes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, Search, UserPlus, Users, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { sumarMontos } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_INICIO } from '@/lib/routes';
import type { CuentaCliente, FormaCliente } from '@/types/clientes';
import { CabeceraPantalla, type NumeroCabecera } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import { VacioErp } from '../VacioErp';
import { HojaDatosCliente } from './HojaDatosCliente';
import { TarjetaCliente } from './TarjetaCliente';

interface PantallaClientesProps {
  clientes: CuentaCliente[];
  isLoading: boolean;
  error: string | null;
  texto: string;
  buscando: boolean;
  guardando: boolean;
  onBuscar: (texto: string) => void;
  onReintentar: () => void;
  onCrear: (f: FormaCliente) => Promise<string | null>;
  // La hoja de nuevo cliente la abre también ?nuevo=1 (la página lleva el estado).
  creando: boolean;
  onCreando: (abierta: boolean) => void;
}

const ID_LISTA = 'lista-clientes';
const NUEVO: FormaCliente = { nombre: '', nit: '', telefono: '', direccion: '' };

// Lo que se debe en total y lo vencido; tocarlos lleva a la lista (deudores primero).
function numeros(clientes: CuentaCliente[], irALista: () => void): NumeroCabecera[] {
  const debe = sumarMontos(clientes.map((c) => c.debe));
  const vencido = sumarMontos(clientes.map((c) => c.vencido));
  if (debe <= 0) return [];
  const lista: NumeroCabecera[] = [{ Icon: Wallet, valor: formatCurrency(debe), texto: 'Por cobrar', onClick: irALista }];
  if (vencido > 0) lista.push({ Icon: AlertTriangle, valor: formatCurrency(vencido), texto: 'Vencido', alerta: true, onClick: irALista });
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
        mensaje={p.texto.trim() ? 'No hay clientes con ese nombre o NIT.' : 'Todavía no hay clientes. Agregá al primero con solo su nombre.'}
      />
    );
  }
  return (
    <ul id={ID_LISTA} tabIndex={-1} aria-label="Clientes" className="flex flex-col gap-2.5 outline-none md:grid md:grid-cols-2 md:items-start 2xl:grid-cols-3">
      {p.clientes.map((c) => <TarjetaCliente key={c.id} cliente={c} />)}
    </ul>
  );
}

export function PantallaClientes(p: PantallaClientesProps) {
  return (
    <div className="flex flex-col gap-3 md:gap-4 lg:gap-5">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Panel' }} Icon={Users} titulo="Clientes"
        frase="Directorio de clientes, cuentas por cobrar y abonos." numeros={p.texto ? [] : numeros(p.clientes, irALista)}
        accion={<Button variant="primary" icon={<UserPlus size={16} aria-hidden />} onClick={() => p.onCreando(true)}>Nuevo cliente</Button>} />
      <Input label="Buscar" type="search" value={p.texto} onChange={(e) => p.onBuscar(e.target.value)}
        placeholder="Nombre o NIT" autoComplete="off" icon={<Search size={16} aria-hidden />}
        hint={p.buscando || (p.isLoading && p.clientes.length > 0) ? 'Buscando…' : undefined} />
      <Contenido p={p} />
      {p.creando && <HojaDatosCliente titulo="Nuevo cliente" inicial={NUEVO} enviando={p.guardando}
        onGuardar={p.onCrear} onCerrar={() => p.onCreando(false)} />}
    </div>
  );
}
