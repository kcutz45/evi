/**
 * HojaConfirmarCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Antes de guardar, el resumen de la compra para confirmarlo:
 *            proveedor y entregas, papel y número, fecha, total contra lo
 *            de bodega y cómo queda el pago (de qué cuenta sale y con qué
 *            saldo queda, o cuánto se debe y para cuándo).
 *
 * POR QUÉ EXISTE: Prueba de usuario con Codex: una compra de contado no se
 *            puede deshacer desde aquí y el botón no repetía a dónde iba
 *            el dinero. Un vistazo antes evita pagar de la cuenta
 *            equivocada o con el total mal escrito. Solo pinta.
 *
 * DEPENDE DE: hooks/useCompra.ts (tipo), lib/facturas.ts, lib/pagos.ts
 * USADO EN:   components/erp/compras/compra/RegistrarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import type { FormaCompra } from '@/hooks/useCompra';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { numeroDocumento, valorDe } from '@/lib/facturas';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { TEXTO_METODO } from '@/lib/pagos';
import type { CuentaDinero } from '@/types/facturas';
import { ComparaBodega } from './ComparaBodega';

interface HojaConfirmarCompraProps {
  forma: FormaCompra;
  cuentas: CuentaDinero[];
  textoBoton: string;
  onConfirmar: () => void;
  onCerrar: () => void;
}

function Renglon({ que, valor }: { que: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <dt className="shrink-0 font-medium text-muted">{que}</dt>
      <dd className="tabular min-w-0 break-words text-right font-semibold">{valor}</dd>
    </div>
  );
}

function papel({ datos }: FormaCompra): string {
  if (datos.tipo === 'sin_documento') return 'Sin documento';
  const numero = datos.numero.trim();
  if (!numero) return `${datos.tipo === 'factura' ? 'Factura' : 'Recibo'} · el número lo anotás después`;
  return datos.tipo === 'factura' ? `Factura ${numeroDocumento('factura', datos.serie.trim(), numero)}` : numeroDocumento('recibo', '', numero);
}

function Pago({ forma, cuentas }: Pick<HojaConfirmarCompraProps, 'forma' | 'cuentas'>) {
  const total = formatCurrency(forma.montos.total);
  if (forma.datos.credito) {
    return <p className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">Queda por pagar {total}: hay que pagarla el {fechaCorta(forma.datos.vence)}.</p>;
  }
  const cuenta = cuentas.find((c) => c.id === forma.pago.cuentaId)?.nombre ?? 'la cuenta elegida';
  const ref = forma.pago.referencia.trim() ? ` · ref. ${forma.pago.referencia.trim()}` : '';
  return (
    <p className="rounded-tile bg-mint-soft px-3 py-2 text-sm font-medium text-mint-ink dark:text-mint-dark">
      Salen {total} de la cuenta «{cuenta}» ({TEXTO_METODO[forma.pago.metodo].toLowerCase()}{ref}). La compra queda pagada, saldo Q0.00.
    </p>
  );
}

export function HojaConfirmarCompra({ forma, cuentas, textoBoton, onConfirmar, onCerrar }: HojaConfirmarCompraProps) {
  const entregas = forma.elegidas.map((r) => r.numero).join(', ');
  return (
    <Hoja titulo="¿Todo bien?" subtitulo="Revisá antes de guardar: una compra de contado no se puede deshacer desde aquí." onCerrar={onCerrar} onEnviar={onConfirmar}>
      <dl className="divide-y divide-line rounded-tile bg-light px-3">
        <Renglon que="Proveedor" valor={forma.proveedor?.nombre ?? '—'} />
        <Renglon que={forma.elegidas.length === 1 ? 'Entrega' : 'Entregas'} valor={entregas} />
        <Renglon que="Comprobante" valor={papel(forma)} />
        <Renglon que="Fecha del comprobante" valor={forma.datos.fecha ? fechaCorta(forma.datos.fecha) : '—'} />
        <Renglon que="Total" valor={formatCurrency(forma.montos.total)} />
      </dl>
      <ComparaBodega bodega={valorDe(forma.elegidas)} papel={leerMonto(forma.datos.total)} />
      <Pago forma={forma} cuentas={cuentas} />
      {forma.error && (
        <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink ring-1 ring-gold">
          {forma.error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCerrar}>Corregir algo</Button>
        <Button type="submit" disabled={forma.enviando}>{forma.enviando ? 'Guardando…' : textoBoton}</Button>
      </div>
    </Hoja>
  );
}
