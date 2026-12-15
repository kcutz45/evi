/**
 * PieConfirmar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El pie fijo de los documentos de inventario (inicial,
 *            ajuste, merma, traslado): valor y un botón en dos pasos.
 *            Primero "Revisar" (marca lo que falta); si todo está bien,
 *            muestra el resumen y "Sí, confirmar".
 *
 * POR QUÉ EXISTE: Confirmar no se puede deshacer (para corregir hay que
 *            hacer otro ajuste). En las pruebas, un solo toque llevaba a
 *            cargar mercadería en la ubicación equivocada o dos veces.
 *
 * USADO EN:   components/erp/inventario/InventarioInicial.tsx,
 *             components/erp/inventario/MovimientoInventario.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, ListChecks } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatCurrency';

interface PieConfirmarProps {
  total: number;
  lineas: number;
  // Qué se va a guardar, en una frase ("Vas a cargar 3 líneas…").
  frase: ReactNode;
  // Lo que falta fuera de las líneas (motivo, destino…); se muestra tras revisar.
  bloqueo?: string | null;
  avisos: number;
  enviando: boolean;
  onRevisar: () => boolean;
  onConfirmar: () => void;
}

function Resumen({ frase, avisos }: Pick<PieConfirmarProps, 'frase' | 'avisos'>) {
  return (
    <div className="flex flex-col gap-1 text-sm font-normal">
      <p className="font-semibold">{frase}</p>
      <p className="text-muted">No se puede deshacer: si algo queda mal, después se corrige con un ajuste.</p>
      {avisos > 0 && <p className="font-medium text-gold-dark">Hay {avisos} aviso{avisos === 1 ? '' : 's'} en amarillo arriba. Revisalos antes.</p>}
    </div>
  );
}

export function PieConfirmar(props: PieConfirmarProps) {
  const [revisando, setRevisando] = useState(false);
  const [revisado, setRevisado] = useState(false);
  const revisar = () => { setRevisado(true); setRevisando(props.onRevisar()); };
  return (
    <div className="sticky bottom-2 z-10 flex flex-col gap-3 rounded-card bg-surface p-4 shadow-float ring-1 ring-line lg:bottom-4">
      {revisando && <Resumen frase={props.frase} avisos={props.avisos} />}
      {revisado && !revisando && props.bloqueo && <p className="text-sm font-medium text-gold-dark">{props.bloqueo}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{props.lineas} línea{props.lineas === 1 ? '' : 's'} · vale</p>
          <p className="tabular whitespace-nowrap text-2xl font-semibold tracking-tight">{formatCurrency(props.total)}</p>
        </div>
        {revisando ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setRevisando(false)}>Volver</Button>
            <Button size="lg" disabled={props.enviando} onClick={props.onConfirmar} icon={<Check size={18} aria-hidden />}>
              {props.enviando ? 'Guardando…' : 'Sí, confirmar'}
            </Button>
          </div>
        ) : (
          <Button size="lg" disabled={props.lineas === 0} onClick={revisar} icon={<ListChecks size={18} aria-hidden />}>Revisar y confirmar</Button>
        )}
      </div>
    </div>
  );
}
