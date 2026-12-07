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
    <div className="flex flex-col gap-6">
      <header className="border-b border-line pb-5">
        <p className="text-xs font-medium text-muted">
          {NOMBRE_RUBRO[empresa.rubro]} · <span className="font-mono">NIT {empresa.nit}</span>
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tighter text-dark">{empresa.nombre}</h1>
        <p className="mt-1 text-sm font-normal text-muted">Tu rol: {rolesDe(empresa, esDueno)}</p>
      </header>

      {pendientes !== null && pendientes > 0 && (
        <Link href={RUTA_PENDIENTES} className="flex items-center justify-between gap-3 rounded-card bg-gold-soft px-4 py-3 text-gold-ink ring-1 ring-gold-dark/20 transition-colors hover:bg-gold-soft/80">
          <p className="text-sm font-medium">{pendientes} autorización{pendientes === 1 ? '' : 'es'} esperando respuesta</p>
          <ArrowUpRight size={16} aria-hidden />
        </Link>
      )}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MODULOS.map(({ href, label, descripcion, Icon }) => (
          <li key={href}>
            <Link href={href} className="group flex h-full flex-col gap-2.5 rounded-card bg-surface p-5 shadow-card ring-1 ring-line transition-colors hover:ring-fuerte/30">
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-tile bg-track text-dark">
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                </span>
                <ArrowUpRight size={15} className="text-muted-faint transition-colors group-hover:text-dark" aria-hidden />
              </div>
              <span className="mt-1 text-base font-semibold tracking-tight text-dark">{label}</span>
              <span className="text-xs font-normal leading-relaxed text-muted">{descripcion}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
