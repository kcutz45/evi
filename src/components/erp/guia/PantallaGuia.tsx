/**
 * PantallaGuia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Guía de inicio rápido: los pasos para comenzar a vender y
 *            un mapa de los módulos con lo que contiene cada uno.
 *
 * POR QUÉ EXISTE: Pedido del dueño (24-dic-2026): que un cliente nuevo
 *            entienda solo qué pertenece a cada módulo. El mapa sale del
 *            mismo menú (gruposNavErp.ts): nunca se desactualiza.
 *
 * DEPENDE DE: PasosArranque, gruposNavErp.ts, lib/pasosArranque.ts
 * USADO EN:   app/(erp)/guia/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { BookOpen, CheckCircle2, ChevronDown, ChevronRight, FlaskConical, Landmark, Route, UserCog, Warehouse } from 'lucide-react';
import Link from 'next/link';
import { useRecorrido } from '@/hooks/useRecorrido';
import { RESUMEN_MODULO, type PasoArranque } from '@/lib/pasosArranque';
import { RUTA_CUENTAS_DINERO, RUTA_INICIO, RUTA_MIEMBROS, RUTA_PRACTICA, RUTA_UBICACIONES } from '@/lib/routes';
import { ACCION_CABECERA, CabeceraPantalla } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import type { EntradaNav } from '../gruposNavErp';
import { AyudaTemas } from './AyudaTemas';
import { PasosArranque } from '../PasosArranque';

function TarjetaModulo({ modulo }: { modulo: EntradaNav }) {
  const enlaces = modulo.hijos ?? (modulo.href ? [{ href: modulo.href, label: 'Abrir' }] : []);
  return (
    <li className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex items-start gap-3">
        <span className="grid size-10 flex-none place-items-center rounded-tile bg-primary-soft text-primary dark:text-dark" aria-hidden><modulo.Icon size={19} strokeWidth={1.75} /></span>
        <div className="min-w-0">
          <h3 className="font-semibold leading-tight">{modulo.label}</h3>
          <p className="mt-0.5 text-sm text-muted">{RESUMEN_MODULO[modulo.id]}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-1.5">
        {enlaces.map((e) => (
          <Link key={e.href} href={e.href} aria-label={modulo.hijos ? undefined : `Abrir ${modulo.label}`}
            className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8">{e.label}</Link>
        ))}
      </div>
    </li>
  );
}

// Lo que se configura una vez; no hace falta para la primera venta.
const CONFIGURAR = [
  { Icon: Warehouse, titulo: 'Bodegas y tiendas', texto: 'Dónde guarda y desde dónde vende.', href: RUTA_UBICACIONES },
  { Icon: Landmark, titulo: 'Cuentas de banco', texto: 'Para pagar y cobrar sin efectivo.', href: RUTA_CUENTAS_DINERO },
  { Icon: UserCog, titulo: 'Personas con acceso', texto: 'Cajeros y demás equipo.', href: RUTA_MIEMBROS },
];

function EnlaceGuia({ Icon, titulo, texto, href }: (typeof CONFIGURAR)[number]) {
  return (
    <Link href={href} className="flex min-h-14 items-center gap-3 rounded-card bg-surface px-4 py-3 shadow-card ring-1 ring-line transition-colors hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <Icon size={20} strokeWidth={1.75} className="flex-none text-primary dark:text-dark" aria-hidden />
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-dark">{titulo}</span><span className="block text-xs text-muted">{texto}</span></span>
      <ChevronRight size={17} className="flex-none text-muted" aria-hidden />
    </Link>
  );
}

function ConfigurarNegocio() {
  return (
    <section aria-labelledby="configurar-negocio">
      <h2 id="configurar-negocio" className="mb-2.5 text-lg font-semibold tracking-tight">Configure su negocio</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{CONFIGURAR.map((c) => <EnlaceGuia key={c.href} {...c} />)}</div>
    </section>
  );
}

// Plegado mientras faltan pasos: primero, lo que sigue.
function MapaModulos({ modulos, abierto }: { modulos: EntradaNav[]; abierto: boolean }) {
  return (
    <details open={abierto} className="group">
      <summary className="mb-2.5 flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-lg font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
        Módulos del sistema <ChevronDown size={18} className="text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {modulos.filter((m) => RESUMEN_MODULO[m.id]).map((m) => <TarjetaModulo key={m.id} modulo={m} />)}
      </ul>
    </details>
  );
}

interface PantallaGuiaProps {
  pasos: PasoArranque[] | null;
  isLoading: boolean;
  error: string | null;
  modulos: EntradaNav[];
  onReintentar: () => void;
}

export function PantallaGuia({ pasos, isLoading, error, modulos, onReintentar }: PantallaGuiaProps) {
  const iniciar = useRecorrido((s) => s.iniciar);
  const completa = pasos?.every((p) => p.hecho);
  return (
    <div className="flex flex-col gap-4">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={BookOpen} titulo="Guía y ayuda" frase="Primeros pasos y cómo se hace cada cosa." numeros={[]}
        accion={<button type="button" onClick={iniciar} className={ACCION_CABECERA}><Route size={17} aria-hidden /> Iniciar recorrido</button>} />
      {isLoading && !pasos && <EsqueletoLista />}
      {error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {error}<button type="button" onClick={onReintentar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      {pasos && !completa && <PasosArranque pasos={pasos} />}
      {completa && <p className="flex items-center gap-2.5 rounded-card bg-mint-soft px-4 py-3 text-sm font-semibold text-mint-dark"><CheckCircle2 size={19} aria-hidden /> Configuración completa.</p>}
      {pasos && <EnlaceGuia Icon={FlaskConical} titulo="Práctica guiada" texto="De un producto a una venta, con datos de prueba que se borran." href={RUTA_PRACTICA} />}
      {pasos && <ConfigurarNegocio />}
      <AyudaTemas />
      {!isLoading && <MapaModulos modulos={modulos} abierto={!pasos || Boolean(completa)} />}
    </div>
  );
}
