/**
 * HojaReciboSueldo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El recibo de un pago o adelanto: verlo, imprimirlo con línea de
 *            firma y, para el Dueño, anularlo.
 *
 * POR QUÉ EXISTE: El empleado firma lo que recibió. Sale en la misma impresora
 *            de tickets (58 u 80 mm).
 *
 * DEPENDE DE: hooks/useAjustesImpresion.ts, compras/anular/MotivoAnular.tsx, lib/sueldos.ts
 * USADO EN:   ./VentanasSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MotivoAnular, motivoCorto } from '@/components/erp/compras/anular/MotivoAnular';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useAjustesImpresion } from '@/hooks/useAjustesImpresion';
import { cn } from '@/lib/cn';
import { fechaConAnio } from '@/lib/dates';
import { renglonesRecibo, tituloPago } from '@/lib/sueldos';
import type { PagoSueldo } from '@/types/sueldos';
import { CifraTabla } from '../CifraTabla';

interface DatosRecibo { negocio: string; empleado: string; p: PagoSueldo; hoy: string }

function Recibo({ negocio, empleado, p, hoy }: DatosRecibo) {
  const fila = 'flex justify-between gap-2';
  return (
    <article className="bg-white p-3 font-mono text-[11px] leading-snug text-black">
      <header className="border-b border-dashed border-black/40 pb-2 text-center">
        <p className="break-words text-sm font-bold uppercase">{negocio}</p>
        <p>Recibo de sueldo {p.numero}</p>
        <p>{fechaConAnio(p.fecha)}</p>
        {p.anulado && <p className="mt-1 border border-black px-2 py-1 font-bold uppercase">*** Anulado ***</p>}
      </header>
      <div className="border-b border-dashed border-black/40 py-2">
        <p className="break-words"><b>Empleado:</b> {empleado}</p>
        {p.clase === 'pago' && <p><b>Corresponde a:</b> {tituloPago(p, hoy)}</p>}
        {p.cuenta && <p><b>Pagado desde:</b> {p.cuenta}</p>}
        {p.nota && <p className="break-words"><b>Nota:</b> {p.nota}</p>}
      </div>
      <div className="flex flex-col gap-1 border-b border-dashed border-black/40 py-2">
        {renglonesRecibo(p).map((r) => <div key={r.texto} className={fila}><span>{r.texto}</span><span className="shrink-0"><CifraTabla monto={r.monto} prefijo={r.resta ? '−' : undefined} ancho="min-w-[4.5rem]" /></span></div>)}
        <div className={cn(fila, 'text-sm font-bold')}><span>TOTAL</span><span className="shrink-0"><CifraTabla monto={p.total} ancho="min-w-[4.5rem]" /></span></div>
      </div>
      <p className="mx-auto mt-12 w-4/5 border-t border-black pt-1 text-center">Recibí conforme</p>
    </article>
  );
}

function ZonaRecibo(datos: DatosRecibo) {
  const [montado, setMontado] = useState(false);
  const { papel } = useAjustesImpresion();
  useEffect(() => setMontado(true), []);
  if (!montado) return null;
  return createPortal(<div className="zona-impresion" aria-hidden><div className={cn('pagina-ticket', papel === 58 ? 'pagina-ticket-58' : 'pagina-ticket-80')}><Recibo {...datos} /></div></div>, document.body);
}

interface HojaReciboSueldoProps extends DatosRecibo {
  puedeAnular: boolean;
  enviando: boolean;
  error: string | null;
  onAnular: (motivo: string) => Promise<boolean>;
  onCerrar: () => void;
}

export function HojaReciboSueldo({ puedeAnular, enviando, error, onAnular, onCerrar, ...datos }: HojaReciboSueldoProps) {
  const { p } = datos;
  const [anulando, setAnulando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [intento, setIntento] = useState(false);
  const enviar = async () => {
    if (!anulando) return;
    setIntento(true);
    if (!motivoCorto(motivo) && !enviando && await onAnular(motivo.trim())) onCerrar();
  };
  return (
    <Hoja lateral titulo={p.clase === 'adelanto' ? 'Adelanto' : 'Recibo de sueldo'} subtitulo={p.numero} onCerrar={onCerrar} onEnviar={() => void enviar()}>
      <ZonaRecibo {...datos} />
      <div className="overflow-hidden rounded-tile ring-1 ring-line"><Recibo {...datos} /></div>
      {p.motivoAnulacion && <p className="text-sm text-muted">Motivo de anulación: {p.motivoAnulacion}</p>}
      <div className="flex flex-col gap-3 md:mt-auto">
        {anulando ? (
          <>
            <p className="text-sm text-muted">{p.cuenta ? `El dinero vuelve a ${p.cuenta}. ` : ''}{p.clase === 'pago' ? 'El pago queda pendiente otra vez.' : 'El adelanto deja de descontarse.'}</p>
            <MotivoAnular motivo={motivo} onMotivo={setMotivo} intento={intento} error={error} anulando={enviando} placeholder="Monto equivocado" textoBoton="Anular pago" />
          </>
        ) : (
          <>
            <Button size="lg" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()}>Imprimir recibo</Button>
            {puedeAnular && !p.anulado && <Button variant="ghost" onClick={() => setAnulando(true)}>Anular pago</Button>}
          </>
        )}
      </div>
    </Hoja>
  );
}
