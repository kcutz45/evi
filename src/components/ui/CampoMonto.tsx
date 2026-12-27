/**
 * CampoMonto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campo grande para escribir un monto en quetzales, con la
 *            "Q" fija y el teclado numérico del celular.
 *
 * POR QUÉ EXISTE: En las hojas (saldo de una cuenta, transferencia,
 *            abono) no cabe la calculadora completa; inputMode="decimal"
 *            abre el teclado de números del celular. El texto se
 *            convierte con leerMonto (lib/formatCurrency.ts).
 * ---------------------------------------------------------------
 */
import { useId } from 'react';
import { useFocoConMouse } from '@/hooks/useFocoConMouse';

interface CampoMontoProps {
  etiqueta: string;
  valor: string;
  onCambiar: (texto: string) => void;
  autoFocus?: boolean;
}

export function CampoMonto({ etiqueta, valor, onCambiar, autoFocus = false }: CampoMontoProps) {
  const id = useId();
  const campo = useFocoConMouse(autoFocus);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-dark">{etiqueta}</label>
      <div className="flex items-center gap-1.5 rounded-tile bg-surface px-3.5 py-2.5 ring-1 ring-line transition-shadow focus-within:ring-2 focus-within:ring-fuerte">
        <span className="text-xl font-medium text-muted-soft" aria-hidden>Q</span>
        <input ref={campo} id={id} type="text" inputMode="decimal" autoComplete="off" value={valor}
          onChange={(e) => onCambiar(e.target.value)} placeholder="0.00"
          className="tabular min-w-0 flex-1 bg-transparent text-2xl font-semibold tracking-tight text-dark outline-none placeholder:text-muted-soft" />
      </div>
    </div>
  );
}
