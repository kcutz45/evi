/**
 * PanelInicio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Inicio del ERP: empresa activa, tu rol, pendientes de
 *            autorización y un acceso a cada módulo.
 *
 * POR QUÉ EXISTE: En el celular solo 4 módulos caben abajo; desde aquí
 *            se llega a todos. Más adelante muestra el resumen del día
 *            (ventas, efectivo, existencias bajas) — fase 7.
 *
 * USADO EN:   app/(erp)/panel/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_PENDIENTES } from '@/lib/routes';
import { NOMBRE_RUBRO, type Empresa } from '@/types/erp';
import { MODULOS } from './navegacionErp';

const NOMBRE_ROL: Record<string, string> = {
  dueno: 'Dueño', gerente: 'Gerente', vendedor: 'Vendedor', cajero: 'Cajero',
  bodeguero: 'Bodeguero', contador: 'Contador', regente: 'Regente',
};

interface PanelInicioProps {
  empresa: Empresa;
  esDueno: boolean;
  pendientes: number | null;
}

function rolesDe(empresa: Empresa, esDueno: boolean): string {
  const roles = empresa.roles.map((r) => NOMBRE_ROL[r] ?? r);
  if (esDueno && !roles.includes('Dueño')) roles.unshift('Dueño');
  return roles.join(', ') || 'Sin rol';
}

export function PanelInicio({ empresa, esDueno, pendientes }: PanelInicioProps) {
  return (
    <div className="flex flex-col gap-3.5 md:gap-5">
      <header className="border-b border-line pb-3 md:pb-5">
        <p className="text-xs font-medium text-muted">
          {NOMBRE_RUBRO[empresa.rubro]} · <span className="font-mono">NIT {empresa.nit}</span>
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tighter text-dark md:text-3xl">{empresa.nombre}</h1>
        <p className="mt-0.5 text-xs font-normal text-muted md:text-sm">Tu rol: {rolesDe(empresa, esDueno)}</p>
      </header>

      {pendientes !== null && pendientes > 0 && (
        <Link href={RUTA_PENDIENTES} className="flex items-center justify-between gap-3 rounded-card bg-gold-soft px-3.5 py-2.5 text-gold-ink ring-1 ring-gold-dark/20 transition-colors hover:bg-gold-soft/80">
          <p className="text-sm font-medium">{pendientes} autorización{pendientes === 1 ? '' : 'es'} esperando respuesta</p>
          <ArrowUpRight size={16} aria-hidden />
        </Link>
      )}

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
