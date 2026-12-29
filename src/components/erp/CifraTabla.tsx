/**
 * CifraTabla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Celda contable para columnas de montos en tablas: la «Q»
 *            siempre alineada a la izquierda y la cifra (con tabular y
 *            decimales) alineada a la derecha.
 *
 * POR QUÉ EXISTE: Punto 87e de docs/ANTIGRAVITY_TAREAS.md. Cuando la «Q»
 *            iba pegada al número, los montos de distinto ancho quedaban
 *            desordenados visualmente. Usa formatCifra de lib/formatCurrency.
 *
 * DEPENDE DE: lib/cn.ts, lib/formatCurrency.ts
 * USADO EN:   Tablas de Compras registradas, Por pagar, Existencias,
 *             Clientes, Reportes y Cuentas de dinero.
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { formatCifra, formatCurrency } from '@/lib/formatCurrency';

interface CifraTablaProps {
  monto: number;
  className?: string;
  tonoQ?: string;
  // Signo opcional delante del monto («+» o «−») en listas de movimientos.
  prefijo?: '+' | '−';
  // Ancho mínimo opcional para alinear columnas de distinto orden de magnitud.
  ancho?: string;
}

export function CifraTabla({ monto, className, tonoQ, prefijo, ancho = 'min-w-[5.75rem]' }: CifraTablaProps) {
  const limpio = Math.abs(monto) < 0.005 ? 0 : monto;
  const negativo = limpio < 0;
  const cifra = formatCifra(Math.abs(limpio));
  const signo = prefijo ?? (negativo ? '−' : '');
  const etiqueta = `${signo}${formatCurrency(Math.abs(limpio))}`;

  return (
    <span className={cn('tabular relative inline-flex w-full items-baseline justify-between gap-1 whitespace-nowrap', ancho, className)}>
      {/* `relative` contiene el texto oculto: sin él, alarga la página y aparece otra barra de desplazamiento. Un aria-label en un <span> no se anuncia en todos los lectores: el monto completo va como texto oculto. */}
      <span className="sr-only">{etiqueta}</span>
      <span aria-hidden className={cn('flex-none font-normal text-muted', tonoQ)}>
        {signo}Q
      </span>
      <span aria-hidden className="text-right">
        {cifra}
      </span>
    </span>
  );
}
