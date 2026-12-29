/**
 * PantallaGuia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Guía completa: los pasos para comenzar a vender y todo lo que
 *            tiene la aplicación, con dónde está y cómo se hace.
 *
 * POR QUÉ EXISTE: Pedido del dueño (24-dic-2026): que un cliente nuevo
 *            entienda solo qué pertenece a cada módulo. El mapa sale del
 *            mismo menú (gruposNavErp.ts): nunca se desactualiza.
 *
 * DEPENDE DE: PasosArranque, MapaGuia, lib/pasosArranque.ts
 * USADO EN:   app/(erp)/guia/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { BookOpen, CheckCircle2, ChevronRight, FileSpreadsheet, FlaskConical, Route, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useRecorrido } from '@/hooks/useRecorrido';
import type { PasoArranque } from '@/lib/pasosArranque';
import { RUTA_IMPORTAR_PRODUCTOS, RUTA_INICIO, RUTA_PRACTICA } from '@/lib/routes';
import { ACCION_CABECERA, CabeceraPantalla } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import type { EntradaNav } from '../gruposNavErp';
import { PasosArranque } from '../PasosArranque';
import { MapaGuia } from './MapaGuia';

interface EnlaceGuiaProps { Icon: LucideIcon; titulo: string; texto: string; href: string }

function EnlaceGuia({ Icon, titulo, texto, href }: EnlaceGuiaProps) {
  return (
    <Link href={href} className="flex min-h-14 items-center gap-3 rounded-card bg-surface px-4 py-3 shadow-card ring-1 ring-line transition-colors hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <Icon size={20} strokeWidth={1.75} className="flex-none text-primary dark:text-dark" aria-hidden />
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-dark">{titulo}</span><span className="block text-xs text-muted">{texto}</span></span>
      <ChevronRight size={17} className="flex-none text-muted" aria-hidden />
    </Link>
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
  // El primero se crea a mano, para entenderlo; los demás ya pueden venir de Excel.
  const conProducto = pasos?.find((p) => p.id === 'productos')?.hecho;
  return (
    <div className="flex flex-col gap-4">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={BookOpen} titulo="Guía y ayuda" frase="Módulos, ubicación y pasos de cada tarea." numeros={[]}
        accion={<button type="button" onClick={iniciar} className={ACCION_CABECERA}><Route size={17} aria-hidden /> Iniciar recorrido</button>} />
      {isLoading && !pasos && <EsqueletoLista />}
      {error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {error}<button type="button" onClick={onReintentar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      {pasos && !completa && <PasosArranque pasos={pasos} />}
      {completa && <p className="flex items-center gap-2.5 rounded-card bg-mint-soft px-4 py-3 text-sm font-semibold text-mint-dark"><CheckCircle2 size={19} aria-hidden /> Configuración completa.</p>}
      {pasos && (
        <div className="grid gap-3 md:auto-cols-fr md:grid-flow-col">
          {conProducto && <EnlaceGuia Icon={FileSpreadsheet} titulo="Suba el resto de sus productos" texto="Carga masiva desde un archivo de Excel." href={RUTA_IMPORTAR_PRODUCTOS} />}
          <EnlaceGuia Icon={FlaskConical} titulo="Práctica guiada" texto="De un producto a una venta, con datos de prueba que se borran." href={RUTA_PRACTICA} />
        </div>
      )}
      {!isLoading && <MapaGuia modulos={modulos} />}
    </div>
  );
}
