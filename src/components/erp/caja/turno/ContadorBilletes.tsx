/**
 * ContadorBilletes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El conteo completo de la caja en cuadrícula: billetes
 *            arriba y monedas abajo, cada uno como tarjeta.
 *
 * POR QUÉ EXISTE: Abrir y cerrar caja cuentan igual; la ventana que lo
 *            usa decide qué hacer con el total. En PC todo cabe sin
 *            desplazarse. Solo pinta.
 *
 * DEPENDE DE: lib/conteoCaja.ts, TarjetaDenominacion.tsx
 * USADO EN:   components/erp/caja/turno/HojaAbrirCaja.tsx
 * ---------------------------------------------------------------
 */
import { BILLETES, MONEDAS, subtotalConteo } from '@/lib/conteoCaja';
import type { Conteo, Denominacion } from '@/types/ventas';
import { TarjetaDenominacion } from './TarjetaDenominacion';

interface ContadorBilletesProps {
  conteo: Conteo;
  onPoner: (d: Denominacion, piezas: number) => void;
  onSumar: (d: Denominacion, cambio: number) => void;
}

function Grupo({ titulo, lista, ...props }: ContadorBilletesProps & { titulo: string; lista: Denominacion[] }) {
  return (
    <section aria-label={titulo}>
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted">{titulo}</h3>
      <ul className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {lista.map((d) => (
          <TarjetaDenominacion key={d} d={d} piezas={props.conteo[d] ?? 0} subtotal={subtotalConteo(props.conteo, d)}
            onPoner={props.onPoner} onSumar={props.onSumar} />
        ))}
      </ul>
    </section>
  );
}

export function ContadorBilletes(props: ContadorBilletesProps) {
  return (
    <div className="flex flex-col gap-4">
      <Grupo {...props} titulo="Billetes" lista={BILLETES} />
      <Grupo {...props} titulo="Monedas" lista={MONEDAS} />
    </div>
  );
}
