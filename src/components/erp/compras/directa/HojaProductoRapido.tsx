/**
 * HojaProductoRapido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Producto nuevo» de Nueva compra: nombre, cómo se
 *            compra (por unidad o por caja/fardo), cuánto costó, precio
 *            de venta unitario y mínimo opcional. Al guardar, entra a
 *            la compra.
 *
 * POR QUÉ EXISTE: Evita desniveles en hoja angosta y oculta «Unidades
 *            por presentación» cuando se compra suelto para que el orden
 *            de llenado sea natural. Solo pinta props de useProductoRapido.
 *
 * DEPENDE DE: hooks/useProductoRapido.ts (tipo), lib/formatCurrency.ts,
 *             components/ui/{Hoja,Input,Button}, Segmentado.tsx
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Segmentado } from '@/components/erp/Segmentado';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import type { useProductoRapido } from '@/hooks/useProductoRapido';
import { escribirMonto, formatCurrency, leerMonto, leerNumero } from '@/lib/formatCurrency';

type Rapido = ReturnType<typeof useProductoRapido>;
type ModoCompra = 'unidad' | 'caja';
type Forma = Rapido['forma'];

function BloqueEmpaque({ forma, falta, cambiar }: {
  forma: Forma; falta: (c: keyof Forma) => string | undefined; cambiar: Rapido['cambiar'];
}) {
  return (
    <div className="grid grid-cols-2 items-start gap-3 rounded-tile bg-light p-3 ring-1 ring-line">
      <Input label="Presentación" value={forma.presentacion} error={falta('presentacion')}
        onChange={(e) => cambiar({ presentacion: e.target.value })} placeholder="Caja, fardo…" autoComplete="off" />
      <Input label="Unidades por caja" inputMode="numeric" value={forma.factor} error={falta('factor')}
        onChange={(e) => cambiar({ factor: e.target.value.replace(/\D/g, '') })} placeholder="24" />
    </div>
  );
}

function hintCosto(forma: Forma, porCaja: boolean): string {
  if (!porCaja) return 'Con IVA incluido, según el comprobante.';
  const costo = leerMonto(forma.costo);
  const factor = leerNumero(forma.factor);
  if (costo && factor && factor >= 2) {
    return `= ${formatCurrency(costo / factor)} por unidad · con IVA incluido`;
  }
  return 'Costo total de esa presentación (con IVA incluido).';
}

function BloquePrecios({ forma, porCaja, falta, cambiar }: {
  forma: Forma; porCaja: boolean; falta: (c: keyof Forma) => string | undefined; cambiar: Rapido['cambiar'];
}) {
  const etiqueta = porCaja && forma.presentacion.trim() ? forma.presentacion.trim().toLowerCase() : 'unidad';
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      <Input label={`Costo por ${etiqueta}`} inputMode="decimal" value={forma.costo} error={falta('costo')}
        onChange={(e) => cambiar({ costo: escribirMonto(e.target.value, forma.costo) })}
        icon={<span className="text-sm font-medium text-muted">Q</span>} hint={hintCosto(forma, porCaja)} />
      <Input label="Precio de venta por unidad (opcional)" inputMode="decimal" value={forma.precio} error={falta('precio')}
        onChange={(e) => cambiar({ precio: escribirMonto(e.target.value, forma.precio) })}
        icon={<span className="text-sm font-medium text-muted">Q</span>} hint="Lo que cobrás por 1 unidad al cliente." />
    </div>
  );
}

export function HojaProductoRapido({ r }: { r: Rapido }) {
  const { forma, cambiar } = r;
  const [modo, setModo] = useState<ModoCompra>(() => (forma.presentacion.trim() ? 'caja' : 'unidad'));
  const falta = (c: keyof Forma) => (r.intento ? r.faltas[c] : undefined);
  const elegirModo = (m: ModoCompra) => {
    setModo(m);
    if (m === 'unidad') cambiar({ presentacion: '', factor: '' });
    else cambiar({ presentacion: forma.presentacion.trim() || 'Caja' });
  };
  return (
    <Hoja titulo="Producto nuevo" subtitulo="Agregá un artículo que aún no está en catálogo para incluirlo en esta compra."
      onCerrar={r.cerrar} onEnviar={r.guardar}>
      <Input label="Nombre del producto" value={forma.nombre} onChange={(e) => cambiar({ nombre: e.target.value })}
        error={falta('nombre')} placeholder="Ej.: Galleta Chiky 8 pack" autoFocus autoComplete="off" />
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-muted">¿Cómo lo comprás?</span>
        <Segmentado etiqueta="Cómo lo comprás" valor={modo} onCambiar={elegirModo} opciones={[
          { valor: 'unidad', texto: 'Por unidad' },
          { valor: 'caja', texto: 'Por caja o fardo' },
        ]} />
        {modo === 'caja' && <BloqueEmpaque forma={forma} falta={falta} cambiar={cambiar} />}
      </div>
      <BloquePrecios forma={forma} porCaja={modo === 'caja'} falta={falta} cambiar={cambiar} />
      <Input label="Existencia mínima (opcional)" inputMode="numeric" value={forma.minimo} error={falta('minimo')}
        onChange={(e) => cambiar({ minimo: e.target.value.replace(/\D/g, '') })}
        hint="En unidades sueltas. Sirve para avisar en «Recomendación de compras»." />
      {r.error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{r.error}</p>}
      <Button type="submit" size="lg" fullWidth disabled={r.enviando}>{r.enviando ? 'Guardando…' : 'Crear y agregar a la compra'}</Button>
    </Hoja>
  );
}
