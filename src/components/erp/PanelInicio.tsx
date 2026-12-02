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

import Link from 'next/link';
import { Card } from '@/components/ui/Card';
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
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-sm font-bold text-muted">{NOMBRE_RUBRO[empresa.rubro]} · NIT {empresa.nit}</p>
        <h1 className="text-2xl font-black tracking-tight">{empresa.nombre}</h1>
        <p className="text-sm font-semibold text-muted-soft">Tu rol: {rolesDe(empresa, esDueno)}</p>
      </header>

      {pendientes !== null && pendientes > 0 && (
        <Card className="ring-1 ring-gold">
          <p className="text-sm font-extrabold">{pendientes} autorización{pendientes === 1 ? '' : 'es'} esperando respuesta</p>
        </Card>
      )}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MODULOS.map(({ href, label, descripcion, Icon, fase }) => (
          <li key={href}>
            <Link href={href} className="flex h-full flex-col gap-2 rounded-card bg-surface p-4 ring-1 ring-line transition-colors hover:ring-dark">
              <Icon size={22} strokeWidth={1.9} aria-hidden />
              <span className="font-extrabold">{label}</span>
              <span className="text-xs font-semibold leading-snug text-muted">{descripcion}</span>
              <span className="mt-auto text-[11px] font-bold uppercase tracking-wide text-muted-faint">Fase {fase}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
