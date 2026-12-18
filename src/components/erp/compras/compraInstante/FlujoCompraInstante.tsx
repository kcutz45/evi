/**
 * FlujoCompraInstante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Asistente de 5 pasos de la «Compra al instante» en un solo
 *            flujo (Tipo → Proveedor y destino → Productos → Pago → Revisar),
 *            reutilizando RielPasos, PasoTipoCompra y BarraAccionesPaso.
 *
 * POR QUÉ EXISTE: Punto 80 de docs/ANTIGRAVITY_TAREAS.md.
 *
 * DEPENDE DE: RielPasos, BarraAccionesPaso, PasoTipoCompra,
 *             PasoProveedorYDestinoMuestra, PasoProductosMuestra,
 *             PasoPagoInstante, PasoRevisarInstante, lib/compraInstante
 * USADO EN:   app/(erp)/muestra-compra-instante/VistaMuestraCompraInstante.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { BarraAccionesPaso } from '@/components/erp/BarraAccionesPaso';
import { PasoTipoCompra } from '@/components/erp/compras/nuevaCompra/PasoTipoCompra';
import { ENTRA_PASO } from '@/components/erp/movimiento';
import { RielPasos } from '@/components/erp/RielPasos';
import { fraseResumenInstante, validarPagoInstante, type DatosCompraInstante } from '@/lib/compraInstante';
import { PasoPagoInstante } from './PasoPagoInstante';
import { PasoProductosMuestra, PasoProveedorYDestinoMuestra } from './PasosPreviosMuestra';
import { PasoRevisarInstante } from './PasoRevisarInstante';

const PASOS = [
  { titulo: 'Tipo de compra', ayuda: '¿Ya entró o va en ruta?' },
  { titulo: 'Proveedor y destino', ayuda: 'Quién vende y dónde entra' },
  { titulo: 'Productos y costo', ayuda: 'Cantidad y comprobante' },
  { titulo: 'Pago', ayuda: 'Contado, parcial o crédito' },
  { titulo: 'Revisar y guardar', ayuda: 'Confirmar todo junto' },
];

interface FlujoCompraInstanteProps {
  datos: DatosCompraInstante;
  paso: number;
  onPaso: (p: number) => void;
  onCambiar: (parcial: Partial<DatosCompraInstante>) => void;
}

function ConfirmadoMuestra({ datos, onReiniciar }: { datos: DatosCompraInstante; onReiniciar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-mint-soft px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-surface text-mint-dark shadow-card">
        <CheckCircle2 size={24} aria-hidden />
      </span>
      <h2 className="text-xl font-semibold text-dark">Simulación lista (sin guardar en base)</h2>
      <p className="max-w-lg text-sm font-medium text-mint-ink dark:text-mint-dark">{fraseResumenInstante(datos)}</p>
      <button type="button" onClick={onReiniciar}
        className="mt-2 min-h-11 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
        Volver a probar
      </button>
    </div>
  );
}

export function FlujoCompraInstante({ datos, paso, onPaso, onCambiar }: FlujoCompraInstanteProps) {
  const [marcar, setMarcar] = useState(false);
  const [listo, setListo] = useState(false);
  const errorPago = paso >= 3 ? validarPagoInstante(datos) : null;
  const ultimo = paso === PASOS.length - 1;

  const seguir = () => {
    if (paso >= 3 && errorPago) {
      setMarcar(true);
      return;
    }
    setMarcar(false);
    if (ultimo) setListo(true);
    else onPaso(paso + 1);
  };

  if (listo) return <ConfirmadoMuestra datos={datos} onReiniciar={() => { setListo(false); onPaso(0); }} />;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_1fr]">
      <aside className="lg:sticky lg:top-0 lg:self-start">
        <RielPasos pasos={PASOS} actual={paso} hecho={PASOS.length - 1} onIr={(n) => { setMarcar(false); onPaso(n); }} />
      </aside>
      <div className="min-w-0 rounded-card bg-surface px-5 pt-5 shadow-card ring-1 ring-line md:px-6 md:pt-6">
        <div key={paso} className={ENTRA_PASO}>
          {paso === 0 && <PasoTipoCompra tipo={datos.tipo} onTipo={(tipo) => onCambiar({ tipo })} />}
          {paso === 1 && <PasoProveedorYDestinoMuestra datos={datos} onCambiar={onCambiar} />}
          {paso === 2 && <PasoProductosMuestra datos={datos} />}
          {paso === 3 && <PasoPagoInstante datos={datos} onCambiar={onCambiar} />}
          {paso === 4 && <PasoRevisarInstante datos={datos} />}
        </div>
        {marcar && errorPago && (
          <p role="alert" className="mt-4 rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{errorPago}</p>
        )}
        <BarraAccionesPaso textoSeguir={ultimo ? 'Guardar todo junto' : 'Seguir'} puedeVolver={paso > 0}
          onAtras={() => { setMarcar(false); onPaso(Math.max(0, paso - 1)); }} onSeguir={seguir}
          nota={ultimo ? 'Simulación visual: no modifica el inventario ni las cuentas reales.' : undefined} />
      </div>
    </div>
  );
}
