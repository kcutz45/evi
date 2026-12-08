/**
 * HojaAbrirCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana para abrir la caja: contar el fondo tocando cada
 *            billete y moneda, revisar el resumen y abrir el turno.
 *
 * POR QUÉ EXISTE: El fondo con que arranca el turno es la base del
 *            cuadre: si se anota mal, el cierre sale descuadrado. Por eso
 *            se cuenta pieza por pieza y se confirma antes de guardar.
 *            Ventana ancha en PC: todo el conteo se ve sin desplazarse,
 *            con el total y el botón siempre abajo.
 *
 * DEPENDE DE: hooks/useConteo.ts, components/ui/Hoja.tsx, ContadorBilletes.tsx
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { LockOpen } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { useConteo } from '@/hooks/useConteo';
import { nombreDenominacion, subtotalConteo } from '@/lib/conteoCaja';
import { DENOMINACIONES_Q } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { formatCifra, formatCurrency } from '@/lib/formatCurrency';
import type { Conteo } from '@/types/ventas';
import { ContadorBilletes } from './ContadorBilletes';

interface HojaAbrirCajaProps {
  nombreCaja: string;
  abriendo: boolean;
  error: string | null;
  onAbrir: (conteo: Conteo) => Promise<boolean>;
  onCerrar: () => void;
}

// Una fila del resumen: la «Q» en su columna y la cifra alineada a la derecha.
function FilaResumen({ texto, monto, total = false }: { texto: string; monto: number; total?: boolean }) {
  return (
    <li className={cn('grid grid-cols-[1fr_auto_8rem] items-baseline gap-x-3 tabular',
      total ? 'mt-1 border-t-2 border-current pt-2 text-xl font-semibold' : 'text-base font-medium')}>
      <span>{texto}</span><span>Q</span><span className="text-right">{formatCifra(monto)}</span>
    </li>
  );
}

// Lo contado, para revisarlo antes de abrir: «11 × Q100 · Q 1,100.00» y el total al final.
function ResumenConteo({ nombreCaja, conteo, total }: { nombreCaja: string; conteo: Conteo; total: number }) {
  const contadas = DENOMINACIONES_Q.filter((d) => (conteo[d] ?? 0) > 0);
  return (
    <div className="flex flex-col gap-4 rounded-card bg-mint-soft p-5 text-mint-ink dark:text-mint-dark">
      <p className="text-lg font-semibold">{total > 0 ? `¿Confirmás abrir ${nombreCaja} con este fondo inicial?` : `¿Confirmás abrir ${nombreCaja} sin fondo inicial?`}</p>
      {contadas.length > 0 && (
        <ul className="flex w-full flex-col gap-1">
          {contadas.map((d) => <FilaResumen key={d} texto={`${conteo[d]} × ${nombreDenominacion(d)}`} monto={subtotalConteo(conteo, d)} />)}
          <FilaResumen texto="Total" monto={total} total />
        </ul>
      )}
      <p className="text-sm font-normal opacity-80">Este monto debe encontrarse físicamente en caja. Al finalizar el turno se realizará el arqueo de cierre.</p>
    </div>
  );
}

export function HojaAbrirCaja({ nombreCaja, abriendo, error, onAbrir, onCerrar }: HojaAbrirCajaProps) {
  const { conteo, total, poner, sumar } = useConteo();
  const [confirmando, setConfirmando] = useState(false);
  const abrir = async () => {
    if (await onAbrir(conteo)) onCerrar();
  };
  const enviar = () => {
    if (confirmando) void abrir();
    else setConfirmando(true);
  };
  return (
    <Hoja tamano={confirmando ? 'normal' : 'medio'} titulo="Abrir caja" onCerrar={onCerrar} onEnviar={enviar}
      subtitulo={confirmando ? 'Revisá el detalle del fondo inicial antes de confirmar.' : 'Ingresá la cantidad de billetes y monedas del fondo inicial (Tab avanza al siguiente campo y Enter continúa).'}>
      {confirmando
        ? <ResumenConteo nombreCaja={nombreCaja} conteo={conteo} total={total} />
        : <ContadorBilletes conteo={conteo} onPoner={poner} onSumar={sumar} />}
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-wrap items-center gap-3 border-t border-line bg-light px-5 py-4">
        <div className="mr-auto">
          <p className="text-xs font-medium text-muted">Fondo inicial</p>
          <MontoGrande monto={total} className="text-3xl text-dark" />
        </div>
        {confirmando ? (
          <>
            <Button variant="ghost" onClick={() => setConfirmando(false)} disabled={abriendo}>Volver a contar</Button>
            <Button type="submit" variant="mint" disabled={abriendo}>{abriendo ? 'Abriendo…' : 'Sí, abrir caja'}</Button>
          </>
        ) : (
          <Button type="submit" variant="primary" icon={<LockOpen size={18} aria-hidden />}>
            {total > 0 ? `Abrir con ${formatCurrency(total)}` : 'Abrir sin fondo'}
          </Button>
        )}
      </div>
    </Hoja>
  );
}
