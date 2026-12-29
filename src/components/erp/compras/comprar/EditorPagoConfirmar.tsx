/**
 * EditorPagoConfirmar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Editores inline compactos para los renglones de «Confirmar»:
 *            fecha de llegada del pedido, ubicación, forma de pago y
 *            comprobante.
 *
 * POR QUÉ EXISTE: Ronda 19 (Puntos 99 y 100): reusa los campos que ya
 *            existen (CamposPago, ModalidadPago, Input, Segmentado) para
 *            que cambiar un valor pre-cargado tome un solo toque.
 *
 * DEPENDE DE: components/ui/Input.tsx, components/erp/Segmentado.tsx,
 *             components/erp/compras/CamposPago.tsx,
 *             components/erp/compras/compraInstante/ModalidadPago.tsx
 * USADO EN:   components/erp/compras/comprar/PasoConfirmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Store, Warehouse } from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/Input';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { sumarDias, textoDia } from '@/lib/calendarioPedidos';
import { cn } from '@/lib/cn';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { hoyGT } from '@/lib/dates';
import { TEXTO_TIPO } from '@/lib/facturas';
import { formatCurrency } from '@/lib/formatCurrency';
import { llegadaSugerida } from '@/lib/pedidos';
import { RUTA_UBICACIONES } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import type { TipoDocumento } from '@/types/facturas';
import type { Ubicacion } from '@/types/inventario';
import { Segmentado } from '../../Segmentado';
import { CamposPago } from '../CamposPago';
import { CamposSaldo, ElegirModalidad } from '../compraInstante/ModalidadPago';

const TIPOS_DOC = (Object.keys(TEXTO_TIPO) as TipoDocumento[]).map((t) => ({ valor: t, texto: TEXTO_TIPO[t] }));

// puedeAgregar false: quien solo revisa (Cajero) no crea bodegas.
export function EditorUbicacion({ ubicaciones, valor, onElegir, puedeAgregar = true }: { ubicaciones: Ubicacion[]; valor: string; onElegir: (id: string) => void; puedeAgregar?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Lugar de recepción" className="flex flex-wrap gap-2">
      {ubicaciones.map((u) => {
        const Icon = u.vendible ? Store : Warehouse;
        const activa = u.id === valor;
        return (
          <button key={u.id} type="button" role="radio" aria-checked={activa} onClick={() => onElegir(u.id)}
            className={cn('inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold ring-1 transition-colors',
              activa ? 'bg-primary text-white ring-primary' : 'bg-light text-dark ring-line hover:ring-dark')}>
            <Icon size={16} aria-hidden /> {u.nombre}
          </button>
        );
      })}
      {puedeAgregar && <Link href={RUTA_UBICACIONES} target="_blank" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-primary hover:bg-track dark:text-dark">
        <Plus size={16} aria-hidden /> Agregar bodega o tienda
      </Link>}
    </div>
  );
}

export function EditorFechaPedido({ proveedor, llega, notas, onFecha, onNotas }: {
  proveedor: Proveedor | undefined;
  llega: string;
  notas: string;
  onFecha: (f: string) => void;
  onNotas: (n: string) => void;
}) {
  const hoy = hoyGT();
  const sugerida = llegadaSugerida(proveedor, hoy);
  const opciones = [
    { fecha: sugerida, texto: `Según sus días · ${textoDia(sugerida)}` },
    { fecha: hoy, texto: 'Hoy' },
    { fecha: sumarDias(hoy, 1), texto: 'Mañana' },
  ].filter((a, i, arr) => arr.findIndex((b) => b.fecha === a.fecha) === i);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {opciones.map((a) => (
          <button key={a.fecha} type="button" onClick={() => onFecha(a.fecha)}
            className={cn('min-h-11 rounded-full px-3.5 text-xs font-semibold ring-1 lg:h-9 lg:min-h-0',
              llega === a.fecha ? 'bg-primary text-white ring-primary' : 'bg-light text-dark ring-line hover:ring-dark')}>
            {a.texto}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Fecha" type="date" min={hoy} value={llega} onChange={(e) => onFecha(e.target.value)} />
        <Input label="Nota (opcional)" value={notas} onChange={(e) => onNotas(e.target.value)} placeholder="Ej. traer de vidrio" />
      </div>
    </div>
  );
}

export function EditorPago({ c }: { c: FormaCompraDirecta }) {
  const total = c.montos.total;
  const saldo = Math.max(0, total - pagoDeHoy(c.doc, total));
  return (
    <div className="flex flex-col gap-3">
      <ElegirModalidad valor={c.doc.modalidad} onElegir={(modalidad) => c.cambiar({ modalidad })} />
      {c.doc.modalidad !== 'credito' && <CamposPago cuentas={c.cuentas.data} pago={c.pago} onCambiar={c.cambiarPago} />}
      <CamposSaldo doc={c.doc} saldo={saldo} onCambiar={c.cambiar} />
    </div>
  );
}

export function EditorDocumento({ c }: { c: FormaCompraDirecta }) {
  const { doc, cambiar } = c;
  return (
    <div className="flex flex-col gap-3">
      <Segmentado etiqueta="Documento" opciones={TIPOS_DOC} valor={doc.tipo} onCambiar={(tipo) => cambiar({ tipo })} />
      {doc.tipo !== 'sin_documento' && (
        <div className={cn('grid gap-3', doc.tipo === 'factura' && 'sm:grid-cols-[8rem_1fr]')}>
          {doc.tipo === 'factura' && <Input label="Serie" value={doc.serie} autoComplete="off" onChange={(e) => cambiar({ serie: e.target.value.toUpperCase() })} />}
          <Input label="Número (opcional)" value={doc.numero} autoComplete="off" onChange={(e) => cambiar({ numero: e.target.value })} />
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Total" inputMode="decimal" value={c.total} onChange={(e) => c.setTotalEscrito(e.target.value)}
          hint={c.separa && c.montos.iva > 0 ? `Incluye ${formatCurrency(c.montos.iva)} de IVA.` : undefined} />
        <Input label="Fecha" type="date" value={doc.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} />
      </div>
    </div>
  );
}
