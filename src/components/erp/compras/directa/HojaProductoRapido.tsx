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
import { useEjemplos } from '@/hooks/useEjemplos';
import type { useProductoRapido } from '@/hooks/useProductoRapido';
import { escribirMonto, formatCurrency, leerMonto, leerNumero } from '@/lib/formatCurrency';

type Rapido = ReturnType<typeof useProductoRapido>;
type ModoCompra = 'unidad' | 'caja';
type Forma = Rapido['forma'];

const QUETZAL = <span className="text-sm font-medium text-muted">Q</span>;

function BloqueEmpaque({ forma, falta, cambiar }: {
  forma: Forma; falta: (c: keyof Forma) => string | undefined; cambiar: Rapido['cambiar'];
}) {
  return (
    <div className="grid grid-cols-2 items-start gap-3 motion-safe:animate-step-in">
      <Input label="Empaque" value={forma.presentacion} error={falta('presentacion')}
        onChange={(e) => cambiar({ presentacion: e.target.value })} placeholder="Caja, fardo…" autoComplete="off" />
      <Input label="Unidades que contiene" inputMode="numeric" value={forma.factor} error={falta('factor')}
        onChange={(e) => cambiar({ factor: e.target.value.replace(/\D/g, '') })} placeholder="24" />
    </div>
  );
}

// Lo que cuesta y lo que deja cada unidad, para revisar antes de guardar.
function Cuentas({ forma }: { forma: Forma }) {
  const costo = leerMonto(forma.costo);
  const factor = forma.presentacion.trim() ? leerNumero(forma.factor) : 1;
  if (!costo || !factor) return null;
  const unidad = costo / factor;
  const precio = leerMonto(forma.precio);
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-card bg-primary-soft p-3.5 text-sm">
      <div><dt className="text-xs text-muted">Costo por unidad</dt><dd className="tabular font-semibold text-dark">{formatCurrency(unidad)}</dd></div>
      {precio && <div><dt className="text-xs text-muted">Ganancia por unidad</dt><dd className="tabular font-semibold text-dark">{formatCurrency(precio - unidad)}</dd></div>}
    </dl>
  );
}

export function HojaProductoRapido({ r }: { r: Rapido }) {
  const { forma, cambiar } = r;
  const ejemplo = useEjemplos().producto;
  const [modo, setModo] = useState<ModoCompra>(() => (forma.presentacion.trim() ? 'caja' : 'unidad'));
  const falta = (c: keyof Forma) => (r.intento ? r.faltas[c] : undefined);
  const elegirModo = (m: ModoCompra) => {
    setModo(m);
    cambiar(m === 'unidad' ? { presentacion: '', factor: '' } : { presentacion: forma.presentacion.trim() || 'Caja' });
  };
  const empaque = modo === 'caja' && forma.presentacion.trim() ? forma.presentacion.trim().toLowerCase() : 'unidad';
  return (
    <Hoja lateral titulo="Producto nuevo" onCerrar={r.cerrar} onEnviar={r.guardar}>
      <Input label="Nombre" value={forma.nombre} onChange={(e) => cambiar({ nombre: e.target.value })}
        error={falta('nombre')} placeholder={`Ej. ${ejemplo.nombre}`} autoFocus autoComplete="off" />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-dark">Se compra por</span>
        <Segmentado etiqueta="Se compra por" valor={modo} onCambiar={elegirModo} opciones={[
          { valor: 'unidad', texto: 'Unidad' }, { valor: 'caja', texto: 'Caja o fardo' },
        ]} />
      </div>
      {modo === 'caja' && <BloqueEmpaque forma={forma} falta={falta} cambiar={cambiar} />}
      <div className="grid grid-cols-2 items-start gap-3">
        <Input label={`Costo por ${empaque}`} inputMode="decimal" value={forma.costo} error={falta('costo')} icon={QUETZAL} hint="Como en la factura"
          onChange={(e) => cambiar({ costo: escribirMonto(e.target.value, forma.costo) })} />
        <Input label="Precio de venta" inputMode="decimal" value={forma.precio} error={falta('precio')} icon={QUETZAL} hint="Por unidad, opcional"
          onChange={(e) => cambiar({ precio: escribirMonto(e.target.value, forma.precio) })} />
      </div>
      <Cuentas forma={forma} />
      <Input label="Existencia mínima" inputMode="numeric" value={forma.minimo} error={falta('minimo')} hint="Unidades, opcional"
        onChange={(e) => cambiar({ minimo: e.target.value.replace(/\D/g, '') })} />
      {r.error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{r.error}</p>}
      <Button type="submit" size="lg" fullWidth className="md:mt-auto" disabled={r.enviando}>{r.enviando ? 'Guardando…' : 'Agregar a la compra'}</Button>
    </Hoja>
  );
}
