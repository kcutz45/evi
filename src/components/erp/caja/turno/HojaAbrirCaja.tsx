/**
 * HojaAbrirCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana para abrir la caja: contar el fondo en una tabla de
 *            billetes y monedas, revisar el resumen y abrir el turno.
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
import { formatCifra } from '@/lib/formatCurrency';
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
    <div className="flex flex-col gap-4 rounded-card bg-light p-5 text-dark">
      <p className="text-lg font-semibold">{total > 0 ? `¿Abrir ${nombreCaja} con este efectivo?` : `¿Abrir ${nombreCaja} sin efectivo?`}</p>
      {contadas.length > 0 && (
        <ul className="flex w-full flex-col gap-1">
          {contadas.map((d) => <FilaResumen key={d} texto={`${conteo[d]} × ${nombreDenominacion(d)}`} monto={subtotalConteo(conteo, d)} />)}
          <FilaResumen texto="Total" monto={total} total />
        </ul>
      )}
      <p className="text-sm text-muted">{total > 0 ? 'Debe ser el dinero que tiene ahora en la caja. Al cerrar se compara con lo vendido.' : 'No tendrá para dar vuelto. Si hay dinero en la caja, vuelva y cuéntelo.'}</p>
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
      subtitulo={confirmando ? undefined : 'Cuente el efectivo que hay en la caja para empezar a vender.'}>
      {confirmando
        ? <ResumenConteo nombreCaja={nombreCaja} conteo={conteo} total={total} />
        : <ContadorBilletes conteo={conteo} onPoner={poner} onSumar={sumar} />}
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-wrap items-center gap-3 border-t border-line bg-light px-5 py-4">
        <div className="mr-auto">
          <p className="text-xs font-medium text-muted">Efectivo para empezar</p>
          <MontoGrande monto={total} className="text-3xl text-dark" />
        </div>
        {confirmando ? (
          <>
            <Button variant="ghost" onClick={() => setConfirmando(false)} disabled={abriendo}>Volver a contar</Button>
            <Button type="submit" variant="primary" disabled={abriendo}>{abriendo ? 'Abriendo…' : 'Sí, abrir caja'}</Button>
          </>
        ) : (
          // Sin contar nada no se ofrece como lo principal: en la prueba se abrió en Q0.00 sin querer.
          <Button type="submit" variant={total > 0 ? 'primary' : 'soft'} icon={<LockOpen size={18} aria-hidden />}>
            {total > 0 ? 'Abrir caja' : 'Abrir sin efectivo'}
          </Button>
        )}
      </div>
    </Hoja>
  );
}
