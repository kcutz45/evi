/**
 * Modulos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista editorial de los módulos que incluye EVI, con índice,
 *            ícono y tres hechos verificables del sistema.
 *
 * POR QUÉ EXISTE: Después del recorrido y el escaparate por rubro, el
 *            cliente confirma en un vistazo que están las funciones que
 *            su negocio necesita. Solo se nombra lo que la app ya hace.
 *
 * DEPENDE DE: components/landing/Recurso.tsx, lucide-react
 * USADO EN:   app/page.tsx
 * ---------------------------------------------------------------
 */

import { BarChart3, Boxes, KeyRound, ShoppingBag, Truck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { Recurso, type NombreRecurso } from './Recurso';

interface Modulo {
  numero: string;
  nombre: string;
  texto: string;
  Icono: LucideIcon;
}

const MODULOS: Modulo[] = [
  { numero: '01', nombre: 'Ventas', texto: 'Contado y crédito, combos, listas de precios y ticket.', Icono: ShoppingBag },
  { numero: '02', nombre: 'Caja', texto: 'Apertura, cierre a ciegas y movimientos de cada turno.', Icono: Wallet },
  { numero: '03', nombre: 'Inventario', texto: 'Bodegas, lotes, vencimientos, mermas y traslados.', Icono: Boxes },
  { numero: '04', nombre: 'Compras', texto: 'Pedidos, facturas, seguimiento en ruta y cuentas por pagar.', Icono: Truck },
  { numero: '05', nombre: 'Clientes', texto: 'Historial, saldos y abonos de cada persona.', Icono: Users },
  { numero: '06', nombre: 'Reportes', texto: 'Ganancia, horarios de mayor venta y en qué invertir.', Icono: BarChart3 },
  { numero: '07', nombre: 'Personal', texto: 'Cada persona entra con su PIN y ve solo lo que le corresponde.', Icono: KeyRound },
];

const HECHOS = [
  'Precios y reportes en quetzales (Q)',
  'Celular, tablet y computadora',
  'Acceso por rol con PIN',
];

const EQUIPO: NombreRecurso[] = ['ticket-pos', 'caja-bodega'];

function EncabezadoModulos() {
  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cielo-claro">
          Plataforma completa
        </span>
        <h2 className="mt-3 text-5xl font-bold leading-[0.92] tracking-tighter sm:text-7xl lg:text-8xl">
          Todo incluido<span className="text-mint">.</span>
        </h2>
      </div>
      <div aria-hidden className="grid grid-cols-2 gap-3 lg:w-[26rem]">
        {EQUIPO.map((r) => (
          <div key={r} className="grid h-36 place-items-center rounded-sheet bg-cielo-palido p-3 lg:h-48">
            <Recurso nombre={r} className="h-full w-auto transition-transform duration-300 motion-safe:hover:scale-105" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Modulos() {
  return (
    <section id="modulos" className="border-t border-white/10 bg-noche px-5 py-20 text-white sm:px-10 lg:px-16 lg:py-32">
      <div className="mx-auto max-w-6xl">
        <EncabezadoModulos />
        <ul className="mt-10 lg:mt-16">
          {MODULOS.map(({ numero, nombre, texto, Icono }) => (
            <li
              key={nombre}
              className="grid gap-2 border-t border-white/15 px-2 py-5 transition hover:bg-white/[0.03] md:grid-cols-[auto_1fr_1.2fr] md:items-center md:gap-6 lg:py-6"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-cielo-claro/80">{numero}</span>
                <span className="flex size-10 items-center justify-center rounded-tile bg-white/[0.06] ring-1 ring-white/10">
                  <Icono className="size-5 text-cielo-claro" aria-hidden />
                </span>
              </div>
              <h3 className="text-3xl font-semibold tracking-tight text-cielo-claro lg:text-4xl">{nombre}</h3>
              <p className="text-base text-white/85 lg:text-lg">{texto}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 grid gap-3 border-t border-white/15 pt-8 sm:grid-cols-3">
          {HECHOS.map((hecho) => (
            <p key={hecho} className="rounded-card bg-white/[0.04] px-4 py-3 text-center text-sm font-medium text-white/85 ring-1 ring-white/10">
              {hecho}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
