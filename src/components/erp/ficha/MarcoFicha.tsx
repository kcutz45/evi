/**
 * MarcoFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El orden de la ficha de cliente y proveedor: dónde está y qué puede hacer,
 *            el perfil a todo el ancho, las pestañas y el contenido.
 *
 * POR QUÉ EXISTE: Referencia «Employee Detail» del dueño (28-dic-2026). El producto lleva otro
 *            orden, con su menú a la izquierda (precios/FichaProducto.tsx).
 *
 * DEPENDE DE: ficha/Pestanas.tsx (ids)
 * USADO EN:   PantallaCuentaCliente.tsx, PantallaProveedor.tsx
 * ---------------------------------------------------------------
 */
import { ArrowLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ID_PANEL_FICHA, idTabFicha } from './Pestanas';

interface MarcoFichaProps {
  volver: { href: string; texto: string };
  nombre: string;
  acciones: ReactNode;
  perfil: ReactNode;
  secciones: ReactNode;
  activa: string;
  children: ReactNode;
}

// «← Clientes › Ana Pérez». En teléfono el nombre ya está justo debajo.
function Miga({ volver, nombre }: Pick<MarcoFichaProps, 'volver' | 'nombre'>) {
  return (
    <nav aria-label="Ruta" className="flex min-w-0 items-center gap-1.5 text-sm">
      <Link href={volver.href} className="inline-flex min-h-11 flex-none items-center gap-1.5 font-medium text-muted hover:text-dark lg:min-h-9">
        <ArrowLeft size={16} aria-hidden /> {volver.texto}
      </Link>
      <ChevronRight size={14} className="hidden flex-none text-muted sm:block" aria-hidden />
      <span aria-current="page" className="hidden min-w-0 truncate font-medium text-dark sm:block">{nombre}</span>
    </nav>
  );
}

export function MarcoFicha({ volver, nombre, acciones, perfil, secciones, activa, children }: MarcoFichaProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 print:block">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 print:hidden">
        <Miga volver={volver} nombre={nombre} />
        <div className="ml-auto flex min-w-0 flex-wrap justify-end gap-2 empty:hidden">{acciones}</div>
      </div>
      <div className="min-w-0 print:hidden">{perfil}</div>
      <div className="sticky -top-1.5 z-20 bg-light lg:static print:hidden">{secciones}</div>
      <div id={ID_PANEL_FICHA} role="tabpanel" aria-labelledby={idTabFicha(activa)} className="min-w-0 pt-1">{children}</div>
    </div>
  );
}
