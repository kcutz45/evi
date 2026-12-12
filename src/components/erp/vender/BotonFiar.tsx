/**
 * BotonFiar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El enlace «Fiar a …» dentro de la hoja de cobro.
 *
 * POR QUÉ EXISTE: Vive aparte para que HojaCobro no importe a HojaFiado
 *            (HojaFiado ya envuelve a HojaCobro: sería un ciclo).
 *
 * DEPENDE DE: nada
 * USADO EN:   components/erp/vender/HojaCobro.tsx
 * ---------------------------------------------------------------
 */
export function BotonFiar({ nombre, onClick }: { nombre: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="min-h-11 self-start text-sm font-medium text-primary underline-offset-2 hover:underline">
      Dar crédito a {nombre}
    </button>
  );
}
