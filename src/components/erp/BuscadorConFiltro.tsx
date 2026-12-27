/**
 * BuscadorConFiltro.tsx
 *
 * PROPÓSITO:  Una sola barra para buscar y, a la derecha, elegir qué se muestra.
 * POR QUÉ EXISTE: Las filas de botones (Todos, Deben, Vencido…) ocupaban espacio y
 *             no se entendían; el dueño pidió meterlas en el buscador (26-dic-2026).
 * DEPENDE DE: components/ui/Input.tsx
 * USADO EN:   clientes/PantallaClientes.tsx, compras/enRuta/PantallaEnRuta.tsx
 */
'use client';

import { ListFilter, Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';

interface BuscadorConFiltroProps<T extends string> {
  etiqueta: string;
  placeholder: string;
  texto: string;
  onTexto: (t: string) => void;
  ayuda?: string;
  filtro: T;
  // Vacías: todavía no hay nada que filtrar.
  opciones: { valor: T; texto: string }[];
  onFiltro: (f: T) => void;
  // Donde se llega a escanear o buscar de una vez.
  autoFocus?: boolean;
}

export function BuscadorConFiltro<T extends string>({ etiqueta, placeholder, texto, onTexto, ayuda, filtro, opciones, onFiltro, autoFocus = false }: BuscadorConFiltroProps<T>) {
  const elegir = (valor: string) => {
    const opcion = opciones.find((o) => o.valor === valor);
    if (opcion) onFiltro(opcion.valor);
  };
  return (
    <Input aria-label={etiqueta} type="search" value={texto} onChange={(e) => onTexto(e.target.value)} placeholder={placeholder}
      autoComplete="off" autoFocus={autoFocus} icon={<Search size={16} aria-hidden />} hint={ayuda}
      trailing={opciones.length > 0 && (
        <label className="flex h-full flex-none items-center gap-1.5 border-l border-line pl-3 text-muted">
          <ListFilter size={16} aria-hidden /><span className="sr-only">Mostrar</span>
          <select value={filtro} onChange={(e) => elegir(e.target.value)}
            className="h-full max-w-[7.5rem] cursor-pointer bg-surface text-base lg:text-sm font-medium text-dark outline-none focus-visible:underline sm:max-w-none">
            {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
          </select>
        </label>
      )} />
  );
}
