/**
 * DatosVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Renglón sobre el buscador de Vender: caja, quién vende, qué venta del
 *            turno es y la fecha con hora.
 *
 * POR QUÉ EXISTE: Los clientes quieren ver a qué hora y quién hace la venta. Va fuera de la
 *            tabla y sin segundos (dueño, 28-dic-2026): ahí competía con los productos.
 *
 * DEPENDE DE: lib/constants.ts (zona horaria)
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { APP_TIME_ZONE } from '@/lib/constants';

// Suficiente para que el minuto cambie a tiempo.
const CADA_MS = 5000;
const HORA = new Intl.DateTimeFormat('es-GT', { timeZone: APP_TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true });
const FECHA = new Intl.DateTimeFormat('es-GT', { timeZone: APP_TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' });

const conMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Reloj() {
  // null al inicio: la hora del servidor y la del equipo no coinciden.
  const [ahora, setAhora] = useState<Date | null>(null);
  useEffect(() => {
    setAhora(new Date());
    const reloj = window.setInterval(() => setAhora(new Date()), CADA_MS);
    return () => window.clearInterval(reloj);
  }, []);
  if (!ahora) return null;
  return <time dateTime={ahora.toISOString()} className="tabular flex-none">{conMayuscula(FECHA.format(ahora))} · <span className="font-medium text-dark">{HORA.format(ahora)}</span></time>;
}

export function DatosVenta({ numero, vende, caja }: { numero: number; vende: string | null; caja: string }) {
  return (
    <div className="hidden items-baseline justify-between gap-4 px-1 text-sm text-muted lg:flex">
      <p className="min-w-0 truncate">{[caja, vende, `Venta ${numero} del turno`].filter(Boolean).join(' · ')}</p>
      <Reloj />
    </div>
  );
}
