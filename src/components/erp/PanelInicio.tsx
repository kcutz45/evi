/**
 * PanelInicio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Inicio del ERP, «Hoy»: qué hay que hacer hoy, las ventas
 *            de hoy y del mes (si el rol las ve) y un acceso a cada módulo.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) que el Panel diga qué
 *            hacer hoy y no sea solo una lista de módulos. Los accesos
 *            siguen abajo: en el celular solo 4 módulos caben en la barra.
 *
 * DEPENDE DE: components/erp/panel/ResumenDeHoy.tsx, lib/accesoErp.ts, lib/dates.ts
 *
 * USADO EN:   app/(erp)/panel/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { puedeEntrar } from '@/lib/accesoErp';
import { fechaLarga } from '@/lib/dates';
import { NOMBRE_RUBRO, type Empresa } from '@/types/erp';
import { MODULOS } from './navegacionErp';
import { ResumenDeHoy, type EstadoResumen } from './panel/ResumenDeHoy';

const NOMBRE_ROL: Record<string, string> = {
  dueno: 'Dueño', gerente: 'Gerente', vendedor: 'Vendedor', cajero: 'Cajero',
  bodeguero: 'Bodeguero', contador: 'Contador', regente: 'Regente',
};

interface PanelInicioProps {
  empresa: Empresa;
  esDueno: boolean;
  pendientes: number | null;
  resumen: EstadoResumen;
}

function rolesDe(empresa: Empresa, esDueno: boolean): string {
  const roles = empresa.roles.map((r) => NOMBRE_ROL[r] ?? r);
  if (esDueno && !roles.includes('Dueño')) roles.unshift('Dueño');
  return roles.join(', ') || 'Sin rol';
}

export function PanelInicio({ empresa, esDueno, pendientes, resumen }: PanelInicioProps) {
  return (
    <div className="flex flex-col gap-3.5 md:gap-5">
      <header className="border-b border-line pb-3 md:pb-5">
        <p className="text-xs font-medium text-muted">
          {resumen.data ? `Hoy, ${fechaLarga(resumen.data.fecha).toLowerCase()}` : 'Hoy'}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tighter text-dark md:text-3xl">{empresa.nombre}</h1>
        <p className="mt-0.5 text-xs font-normal text-muted md:text-sm">
          {NOMBRE_RUBRO[empresa.rubro]} · <span className="font-mono">NIT {empresa.nit}</span> · Tu rol: {rolesDe(empresa, esDueno)}
        </p>
      </header>

      <ResumenDeHoy resumen={resumen} pendientes={pendientes} />

      <h2 className="-mb-1 text-sm font-medium text-muted md:-mb-2">Ir a</h2>

      <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4 lg:[&:has(>li:nth-child(3):last-child)]:grid-cols-3 lg:[&:has(>li:nth-child(5):last-child)]:grid-cols-3 lg:[&:has(>li:nth-child(6):last-child)]:grid-cols-3 lg:[&:has(>li:nth-child(9):last-child)]:grid-cols-3">
        {MODULOS.filter((m) => puedeEntrar(m.href, esDueno, empresa.roles)).map(({ href, label, descripcion, Icon }) => (
          <li key={href}>
            <Link href={href} className="group flex h-full flex-col gap-1.5 rounded-card bg-surface p-3.5 shadow-card ring-1 ring-line transition-colors hover:ring-fuerte/30 md:gap-2 md:p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-8 place-items-center rounded-tile bg-track text-dark md:size-9">
                  <Icon size={17} strokeWidth={1.75} aria-hidden />
                </span>
                <ArrowUpRight size={15} className="text-muted-faint transition-colors group-hover:text-dark" aria-hidden />
              </div>
              <span className="mt-0.5 truncate text-sm font-semibold tracking-tight text-dark md:text-base">{label}</span>
              <span className="line-clamp-2 text-xs font-normal leading-snug text-muted">{descripcion}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
