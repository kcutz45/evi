/**
 * HojaDetalleGasto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los datos de un gasto y, para el Dueño, anularlo con motivo.
 *
 * POR QUÉ EXISTE: Nada se borra: al anular, el dinero vuelve a su cuenta y
 *            el gasto queda en la lista como anulado.
 *
 * DEPENDE DE: compras/anular/MotivoAnular.tsx, components/ui/Hoja.tsx
 * USADO EN:   ./PantallaGastos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { MotivoAnular, motivoCorto } from '@/components/erp/compras/anular/MotivoAnular';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { TEXTO_TIPO_GASTO } from '@/lib/gastos';
import type { Gasto } from '@/types/gastos';

interface HojaDetalleGastoProps {
  gasto: Gasto;
  puedeAnular: boolean;
  enviando: boolean;
  error: string | null;
  onAnular: (motivo: string) => Promise<boolean>;
  onCerrar: () => void;
}

const datosDe = (g: Gasto): [string, string | null][] => [
  ['Categoría', `${g.categoria} · ${TEXTO_TIPO_GASTO[g.tipo].uno}`], ['Fecha', fechaConAnio(g.fecha)], ['Cuenta de origen', g.cuenta],
  ['Comprobante', g.comprobante], ['Registrado por', g.registro], ['Motivo de anulación', g.motivoAnulacion],
];

export function HojaDetalleGasto({ gasto, puedeAnular, enviando, error, onAnular, onCerrar }: HojaDetalleGastoProps) {
  const [anulando, setAnulando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [intento, setIntento] = useState(false);
  const enviar = async () => {
    if (!anulando) return;
    setIntento(true);
    if (!motivoCorto(motivo) && !enviando && await onAnular(motivo.trim())) onCerrar();
  };
  return (
    <Hoja lateral titulo={gasto.descripcion} subtitulo={gasto.numero ?? undefined} onCerrar={onCerrar} onEnviar={() => void enviar()}>
      <p className="tabular text-3xl font-semibold tracking-tight text-dark">{formatCurrency(gasto.monto)}{gasto.anulado && <span className="ml-2 text-sm font-medium text-gold-ink">Anulado</span>}</p>
      <dl className="flex flex-col divide-y divide-line border-y border-line text-sm">
        {datosDe(gasto).filter(([, valor]) => valor).map(([nombre, valor]) => (
          <div key={nombre} className="flex items-baseline justify-between gap-4 py-2.5"><dt className="flex-none text-muted">{nombre}</dt><dd className="min-w-0 break-words text-right font-medium text-dark">{valor}</dd></div>
        ))}
      </dl>
      {puedeAnular && !gasto.anulado && (
        <div className="flex flex-col gap-3 md:mt-auto">
          {anulando ? (
            <>
              <p className="text-sm text-muted">El dinero vuelve a {gasto.cuenta ?? 'su cuenta'}.</p>
              <MotivoAnular motivo={motivo} onMotivo={setMotivo} intento={intento} error={error} anulando={enviando} placeholder="Monto equivocado" textoBoton="Anular gasto" />
            </>
          ) : <Button variant="soft" onClick={() => setAnulando(true)}>Anular gasto</Button>}
        </div>
      )}
    </Hoja>
  );
}
