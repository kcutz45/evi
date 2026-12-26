/**
 * Visitadores.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Personas que visitan de parte del proveedor: el contacto principal y los demás, con teléfono, línea y días.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026) recibe a varios visitadores de un mismo proveedor.
 *
 * DEPENDE DE: hooks/useVisitadores.ts, lib/visitadores.ts, HojaVisitador
 * USADO EN:   compras/proveedor/ResumenProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { PencilLine, Phone, Plus, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useVisitadores } from '@/hooks/useVisitadores';
import { detalleVisitador } from '@/lib/visitadores';
import type { Proveedor } from '@/types/compras';
import type { Visitador } from '@/types/visitadores';
import { Avatar } from '../../ficha/Avatar';
import { TARJETA_FICHA } from '../../productos/ficha/estilosFicha';
import { VacioErp } from '../../VacioErp';
import { HojaVisitador } from './HojaVisitador';

const ACCION = 'grid size-11 flex-none place-items-center rounded-full text-muted ring-1 ring-line hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:size-9';

interface RenglonProps { nombre: string; detalle: string; telefono: string | null; principal?: boolean; onEditar?: () => void }

function Renglon({ nombre, detalle, telefono, principal, onEditar }: RenglonProps) {
  const texto = [detalle, telefono].filter(Boolean).join(' · ');
  return (
    <li className="flex min-h-14 items-center gap-3 py-2">
      <Avatar nombre={nombre} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 break-words text-sm font-semibold">{nombre}{principal && <Badge tone="mint">Principal</Badge>}</p>
        {texto && <p className="break-words text-xs text-muted">{texto}</p>}
      </div>
      {telefono && <a href={`tel:${telefono}`} aria-label={`Llamar a ${nombre}`} className={ACCION}><Phone size={16} aria-hidden /></a>}
      {onEditar && <button type="button" onClick={onEditar} aria-label={`Editar a ${nombre}`} className={ACCION}><PencilLine size={16} aria-hidden /></button>}
    </li>
  );
}

function Lista({ v, p, onEditar }: { v: ReturnType<typeof useVisitadores>; p: Proveedor; onEditar?: (x: Visitador) => void }) {
  if (v.isLoading && v.data.length === 0) return <p className="text-sm text-muted">Cargando…</p>;
  if (!v.error && !p.contacto && v.data.length === 0) return <VacioErp compacto Icon={UserRound} mensaje="No hay visitadores registrados." />;
  return (
    <>
      <ul className="flex flex-col divide-y divide-line">
        {p.contacto && <Renglon nombre={p.contacto} detalle="" telefono={p.telefono} principal />}
        {v.data.map((x) => <Renglon key={x.id} nombre={x.nombre} detalle={detalleVisitador(x)} telefono={x.telefono} onEditar={onEditar && (() => onEditar(x))} />)}
      </ul>
      {v.error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">
          {v.error}<button type="button" onClick={v.recargar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
    </>
  );
}

export function Visitadores({ companyId, proveedor, puedeEditar }: { companyId: string; proveedor: Proveedor; puedeEditar: boolean }) {
  const v = useVisitadores(companyId, proveedor.id);
  const [abierto, setAbierto] = useState<Visitador | 'nuevo' | null>(null);
  const elegido = abierto === 'nuevo' ? null : abierto;
  return (
    <section className={TARJETA_FICHA} aria-label="Visitadores">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Visitadores</h2>
        {puedeEditar && !v.error && <Button variant="soft" icon={<Plus size={16} aria-hidden />} onClick={() => setAbierto('nuevo')}>Agregar</Button>}
      </div>
      <Lista v={v} p={proveedor} onEditar={puedeEditar ? setAbierto : undefined} />
      {abierto && (
        <HojaVisitador visitador={elegido} enviando={v.enviando} onGuardar={(f) => v.guardar(elegido?.id ?? null, f)}
          onQuitar={elegido ? () => v.quitar(elegido.id) : undefined} onCerrar={() => setAbierto(null)} />
      )}
    </section>
  );
}
