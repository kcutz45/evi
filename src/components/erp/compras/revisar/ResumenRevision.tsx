/**
 * ResumenRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Al lado de la lista: quién compró, quién revisa, dónde se guarda, lo
 *            que no llegó y el botón de confirmar.
 *
 * POR QUÉ EXISTE: Lo que falta se lee antes de guardar y queda anotado en Por recibir.
 *
 * DEPENDE DE: comprar/EditorPagoConfirmar.tsx (EditorUbicacion), lib/revisarEntrega.ts
 * USADO EN:   components/erp/compras/revisar/RevisarEntrega.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { PackageCheck } from 'lucide-react';
import { CifraTabla } from '@/components/erp/CifraTabla';
import { Button } from '@/components/ui/Button';
import type { FormaRevision } from '@/hooks/useRevisarEntrega';
import { noLlegoDe } from '@/lib/revisarEntrega';
import type { Ubicacion } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { EditorUbicacion } from '../comprar/EditorPagoConfirmar';

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return <div className="flex items-baseline justify-between gap-3 py-2 text-sm"><dt className="flex-none text-muted">{etiqueta}</dt><dd className="min-w-0 break-words text-right font-semibold text-dark">{children}</dd></div>;
}

function NoLlego({ forma }: { forma: FormaRevision }) {
  const faltan = forma.lineas.filter((l) => noLlegoDe(l) > 0);
  if (faltan.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 rounded-tile bg-gold-soft px-3 py-2.5 text-sm text-gold-ink">
      <p className="font-semibold">Entrega incompleta. Los faltantes quedan en Por recibir:</p>
      <ul>
        {faltan.map((l) => (
          <li key={l.linea.id} className="flex items-baseline justify-between gap-3"><span className="min-w-0 break-words">{l.nombre}</span><span className="tabular flex-none font-semibold">{noLlegoDe(l).toLocaleString('es-GT')}</span></li>
        ))}
      </ul>
    </div>
  );
}

interface ResumenRevisionProps { forma: FormaRevision; pedido: Pedido; ubicaciones: Ubicacion[]; revisa: string; puedeCrearUbicacion: boolean; onGuardar: () => void }

export function ResumenRevision({ forma, pedido, ubicaciones, revisa, puedeCrearUbicacion, onGuardar }: ResumenRevisionProps) {
  const { factura, compro } = pedido.seguimiento ?? { factura: null, compro: null };
  return (
    <aside aria-label="Resumen de la revisión" className="flex flex-col gap-4 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line lg:sticky lg:top-4">
      <dl className="divide-y divide-line">
        {compro && <Dato etiqueta="Compró">{compro}</Dato>}
        <Dato etiqueta="Revisa">{revisa}</Dato>
        {factura && <Dato etiqueta="Total del ticket"><CifraTabla monto={factura.total} /></Dato>}
      </dl>
      <section aria-label="Lugar de recepción" className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">Lugar de recepción</h2>
        <EditorUbicacion ubicaciones={ubicaciones} valor={forma.ubicacionId} onElegir={forma.elegirUbicacion} puedeAgregar={puedeCrearUbicacion} />
      </section>
      <NoLlego forma={forma} />
      {forma.marcar && forma.falta && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>}
      <Button className="w-full" icon={<PackageCheck size={17} aria-hidden />} disabled={forma.enviando} onClick={onGuardar}>
        {forma.enviando ? 'Guardando…' : 'Confirmar recepción'}
      </Button>
    </aside>
  );
}
