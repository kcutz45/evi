/**
 * ContadorBilletes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El conteo completo de la caja como tabla: billetes a la
 *            izquierda y monedas a la derecha; en teléfono, una tras otra.
 *
 * POR QUÉ EXISTE: Abrir y cerrar caja cuentan igual; la ventana que lo
 *            usa decide qué hacer con el total. En PC todo cabe sin
 *            desplazarse. Solo pinta.
 *
 * DEPENDE DE: lib/conteoCaja.ts, FilaDenominacion.tsx
 * USADO EN:   components/erp/caja/turno/HojaAbrirCaja.tsx
 * ---------------------------------------------------------------
 */
import { BILLETES, MONEDAS, subtotalConteo } from '@/lib/conteoCaja';
import type { Conteo, Denominacion } from '@/types/ventas';
import { FilaDenominacion } from './FilaDenominacion';

interface ContadorBilletesProps {
  conteo: Conteo;
  onPoner: (d: Denominacion, piezas: number) => void;
  onSumar: (d: Denominacion, cambio: number) => void;
}

function Grupo({ titulo, lista, ...props }: ContadorBilletesProps & { titulo: string; lista: Denominacion[] }) {
  return (
    <section aria-label={titulo} className="min-w-0">
      <div className="grid grid-cols-[3.5rem_auto_minmax(0,1fr)] items-end gap-2 border-b border-line pb-1.5 text-xs text-muted">
        <h3 className="text-sm font-semibold text-dark">{titulo}</h3>
        <span className="w-[9.25rem] text-center lg:w-[8.25rem]">Cuántos hay</span>
        <span className="text-right">Suman</span>
      </div>
      <ul className="divide-y divide-line/60">
        {lista.map((d) => (
          <FilaDenominacion key={d} d={d} piezas={props.conteo[d] ?? 0} subtotal={subtotalConteo(props.conteo, d)}
            onPoner={props.onPoner} onSumar={props.onSumar} />
        ))}
      </ul>
    </section>
  );
}

export function ContadorBilletes(props: ContadorBilletesProps) {
  return (
    <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
      <Grupo {...props} titulo="Billetes" lista={BILLETES} />
      <Grupo {...props} titulo="Monedas" lista={MONEDAS} />
    </div>
  );
}
