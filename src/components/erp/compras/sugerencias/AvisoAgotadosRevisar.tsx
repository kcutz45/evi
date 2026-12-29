/**
 * AvisoAgotadosRevisar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Línea gris discreta en el paso «Revisar» de Nueva compra y
 *            Nuevo pedido cuando quedaron productos agotados de ese
 *            proveedor sin agregar, con enlace rápido «Agregar».
 *
 * POR QUÉ EXISTE: Ronda 18 (Punto 95): recuerda los agotados pendientes
 *            antes de guardar sin frenar ni obligar a pedirlos.
 *
 * DEPENDE DE: hooks/useSugerenciasProveedor.ts
 * USADO EN:   components/erp/compras/recepcion/RevisarRecepcion.tsx,
 *             components/erp/compras/pedidos/PasosPedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';

interface AvisoAgotadosRevisarProps {
  sugerencias?: SugerenciasProveedor;
}

export function AvisoAgotadosRevisar({ sugerencias }: AvisoAgotadosRevisarProps) {
  const agotados = sugerencias && !sugerencias.error
    ? sugerencias.items.filter((it) => it.urgencia === 'agotado')
    : [];
  if (agotados.length === 0) return null;

  const n = agotados.length;
  const frase = n === 1 ? 'Quedó 1 agotado sin pedir' : `${n} productos agotados sin incluir`;
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted">
      <span>{frase}</span>
      <span aria-hidden>·</span>
      <button
        type="button"
        onClick={() => sugerencias?.agregar(agotados)}
        className="inline-flex min-h-11 items-center rounded font-semibold text-dark underline decoration-line underline-offset-4 transition-colors hover:text-primary hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-0"
      >
        Agregar
      </button>
    </p>
  );
}
