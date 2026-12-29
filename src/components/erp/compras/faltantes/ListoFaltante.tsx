/**
 * ListoFaltante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que quedó al resolver un faltante, con el monto que guardó la base.
 *
 * POR QUÉ EXISTE: El monto de la hoja es anticipado; aquí se muestra el definitivo.
 *
 * DEPENDE DE: anular/MotivoAnular.tsx (ListoAnular)
 * USADO EN:   components/erp/compras/faltantes/HojaFaltantes.tsx
 * ---------------------------------------------------------------
 */
import { formatCurrency } from '@/lib/formatCurrency';
import type { RespuestaFaltante } from '@/lib/faltantes';
import type { FaltanteResuelto } from '@/types/faltantes';
import { ListoAnular, PUNTO_ANULAR } from '../anular/MotivoAnular';

function queQuedo(r: FaltanteResuelto): string {
  const monto = formatCurrency(r.monto);
  if (r.como === 'dinero') return `Entraron ${monto} a ${r.cuenta ?? 'la cuenta elegida'}.`;
  if (r.como === 'perdida') return `Se registraron ${monto} como pérdida.`;
  if (r.disponible <= 0) return `La deuda bajó ${monto}.`;
  const favor = `Quedan ${formatCurrency(r.disponible)} a su favor con este proveedor.`;
  return r.monto > r.disponible ? `La deuda bajó ${formatCurrency(r.monto - r.disponible)}. ${favor}` : favor;
}

export function ListoFaltante({ como, resuelto, onCerrar }: { como: RespuestaFaltante | null; resuelto: FaltanteResuelto | null; onCerrar: () => void }) {
  return (
    <ListoAnular titulo="Guardado correctamente." onCerrar={onCerrar}>
      {resuelto && <p className={PUNTO_ANULAR}>{queQuedo(resuelto)}</p>}
      {como !== null && <p className="text-xs text-muted">Si fue un error, puede deshacerlo en la cuenta del proveedor.</p>}
    </ListoAnular>
  );
}
