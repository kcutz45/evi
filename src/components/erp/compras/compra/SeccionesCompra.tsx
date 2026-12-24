/**
 * SeccionesCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las partes de «Registrar compra»: de qué recepción es, qué
 *            documento dieron y su número, cuánto dice el papel y cómo se
 *            paga.
 *
 * POR QUÉ EXISTE: Una sola pantalla, de arriba abajo, todo ya lleno con
 *            lo que casi siempre es. Solo pinta: el estado vive en
 *            hooks/useCompra.ts.
 *
 * USADO EN:   components/erp/compras/compra/RegistrarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, PackageCheck, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Input } from '@/components/ui/Input';
import type { FormaCompra } from '@/hooks/useCompra';
import { cn } from '@/lib/cn';
import { TEXTO_TIPO, valorDe } from '@/lib/facturas';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { CuentaDinero, TipoDocumento } from '@/types/facturas';
import { Segmentado } from '../../Segmentado';
import { CamposPago } from '../CamposPago';
import { ComparaBodega } from './ComparaBodega';

const TIPOS = (Object.keys(TEXTO_TIPO) as TipoDocumento[]).map((t) => ({ valor: t, texto: TEXTO_TIPO[t] }));

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5 first:border-0 first:pt-0">
      <h2 className="text-base font-semibold tracking-tight">{titulo}</h2>
      {children}
    </section>
  );
}

export function DeQueRecepcion({ forma }: { forma: FormaCompra }) {
  const chip = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 lg:min-h-0';
  return (
    <Bloque titulo={forma.proveedor?.nombre ?? 'Proveedor'}>
      <div className="flex flex-wrap gap-2">
        {forma.elegidas.map((r) => (
          <button key={r.id} type="button" onClick={() => r.id !== forma.base?.id && forma.alternar(r.id)} className={cn(chip, 'bg-fuerte text-fuerte-ink ring-fuerte')}>
            {r.id === forma.base?.id ? <PackageCheck size={15} aria-hidden /> : <Check size={15} aria-hidden />} {r.numero} · {formatCurrency(r.valor)}
          </button>
        ))}
        {forma.otras.filter((r) => !forma.ids.includes(r.id)).map((r) => (
          <button key={r.id} type="button" onClick={() => forma.alternar(r.id)} title="Si vienen en el mismo papel" className={cn(chip, 'bg-surface text-muted ring-line hover:text-dark')}>
            <Plus size={15} aria-hidden /> {r.numero} · {formatCurrency(r.valor)}
          </button>
        ))}
      </div>
      <p className="text-xs font-normal text-muted">
        Esta mercadería ya ingresó al inventario con la recepción seleccionada.
      </p>
      {forma.otras.length > 0 && <p className="text-xs font-medium text-muted-soft">Si un comprobante cubre varias entregas, tocá las otras para juntarlas.</p>}
    </Bloque>
  );
}

export function Documento({ forma }: { forma: FormaCompra }) {
  const { datos, cambiar } = forma;
  return (
    <Bloque titulo="Comprobante de compra">
      <Segmentado etiqueta="Documento" opciones={TIPOS} valor={datos.tipo} onCambiar={(tipo) => cambiar({ tipo })} />
      {datos.tipo === 'sin_documento' ? (
        <p className="text-sm font-normal text-muted">Queda registrada con el número de la recepción. No lleva IVA que descontar.</p>
      ) : (
        <div className={cn('grid gap-3', datos.tipo === 'factura' && 'sm:grid-cols-[9rem_1fr]')}>
          {datos.tipo === 'factura' && <Input label="Serie (opcional)" value={datos.serie} onChange={(e) => cambiar({ serie: e.target.value.toUpperCase() })} autoComplete="off" />}
          <Input label={datos.tipo === 'factura' ? 'Número de factura' : 'Número de recibo (si son varios: 101, 102, 103)'} value={datos.numero}
            onChange={(e) => cambiar({ numero: e.target.value })} autoComplete="off" hint="Si no lo tenés a mano, dejalo vacío: lo anotás después en Compras registradas." />
        </div>
      )}
    </Bloque>
  );
}

export function Monto({ forma }: { forma: FormaCompra }) {
  const { datos, cambiar, montos } = forma;
  const [descuento, setDescuento] = useState(Boolean(datos.descuento));
  return (
    <Bloque titulo="Total y fecha del comprobante">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Total a pagar" inputMode="decimal" value={datos.total} onChange={(e) => cambiar({ total: e.target.value })}
          hint={forma.separa && montos.iva > 0 ? `Trae ${formatCurrency(montos.iva)} de IVA incluido.` : undefined} />
        <Input label="Fecha del comprobante" type="date" value={datos.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} />
      </div>
      <ComparaBodega bodega={valorDe(forma.elegidas)} papel={leerMonto(datos.total)} />
      {datos.tipo === 'factura' && (descuento
        ? <Input label="Descuento que trae la factura" inputMode="decimal" value={datos.descuento} onChange={(e) => cambiar({ descuento: e.target.value })} hint="El total de arriba ya lo trae restado." />
        : <button type="button" onClick={() => setDescuento(true)} className="inline-flex min-h-11 w-fit items-center gap-1 text-xs font-medium text-muted hover:text-dark lg:min-h-0"><Plus size={14} aria-hidden /> La factura trae descuento</button>)}
    </Bloque>
  );
}

export function ComoPaga({ forma, cuentas }: { forma: FormaCompra; cuentas: CuentaDinero[] }) {
  const { datos, cambiar } = forma;
  return (
    <Bloque titulo="Pago de la compra">
      <Segmentado etiqueta="Forma de pago" valor={datos.credito ? 'credito' : 'contado'} onCambiar={(v) => cambiar({ credito: v === 'credito' })}
        opciones={[{ valor: 'contado', texto: 'De contado (ahora)' }, { valor: 'credito', texto: 'Al crédito (después)' }]} />
      {datos.credito ? (
        <div className="sm:max-w-xs">
          <Input label="Fecha de vencimiento" type="date" value={datos.vence} onChange={(e) => cambiar({ vence: e.target.value })} />
        </div>
      ) : (
        <CamposPago cuentas={cuentas} pago={forma.pago} onCambiar={forma.cambiarPago} />
      )}
    </Bloque>
  );
}
