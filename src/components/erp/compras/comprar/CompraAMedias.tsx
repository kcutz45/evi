/**
 * CompraAMedias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuando el guardado quedó a medias: qué ya está registrado, qué falta, por qué falló y cómo salir.
 *
 * POR QUÉ EXISTE: La pantalla se quedaba en «Terminar de guardar» sin decir el motivo ni dejar terminar (dueño, 29-dic-2026).
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Circle, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { RUTA_FACTURAS } from '@/lib/routes';

interface CompraAMediasProps { enRuta: boolean; faltaSoloPago: boolean; error: string | null }

function Punto({ hecho, texto }: { hecho: boolean; texto: string }) {
  const Icon = hecho ? Check : Circle;
  return <li className="flex items-center gap-2 text-sm text-dark"><Icon size={16} className={hecho ? 'flex-none text-mint-dark' : 'flex-none text-muted'} aria-hidden /> {texto}<span className="text-muted">{hecho ? 'Registro completo' : 'Pendiente'}</span></li>;
}

export function ErrorGuardar({ error }: { error: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: 'center' }); }, [error]);
  return (
    <div ref={ref} role="alert" className="flex gap-2.5 rounded-tile bg-gold-soft px-3.5 py-3 text-gold-ink">
      <TriangleAlert size={18} className="mt-0.5 flex-none" aria-hidden />
      <div className="min-w-0"><p className="text-sm font-semibold">No fue posible completar el registro</p><p className="text-sm">{error}</p></div>
    </div>
  );
}

export function CompraAMedias({ enRuta, faltaSoloPago, error }: CompraAMediasProps) {
  return (
    <section aria-label="Estado del registro" className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      {error && <ErrorGuardar error={error} />}
      <ul className="flex flex-col gap-1.5">
        {!enRuta && <Punto hecho texto="Inventario" />}
        <Punto hecho={faltaSoloPago} texto="Compra" />
        <Punto hecho={false} texto="Pago" />
      </ul>
      <p className="text-sm text-muted">
        {faltaSoloPago ? 'Cambie la cuenta o la forma de pago e intente de nuevo, o termine ahora: el saldo queda en Créditos activos.'
          : 'Intente de nuevo o termine ahora: la entrega queda sin comprobante en el historial de compras.'}
      </p>
      <Link href={RUTA_FACTURAS} className="-my-1 inline-flex min-h-11 w-fit items-center text-sm font-semibold text-primary hover:underline dark:text-dark lg:min-h-0">Terminar sin registrar el pago</Link>
    </section>
  );
}
