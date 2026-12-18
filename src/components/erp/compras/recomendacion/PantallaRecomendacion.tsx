/**
 * PantallaRecomendacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla completa de «Recomendación de compras» (Punto 70):
 *            encabezado con 3 cifras, alternador Por urgencia / Por
 *            proveedor, grupos explicativos, acciones por proveedor y
 *            estados de carga, vacío y error.
 *
 * POR QUÉ EXISTE: Decir qué comprar, por qué y a quién, y llevar la
 *            lista a un pedido o a una compra sin volver a escribirla.
 *            Los datos los arma hooks/useRecomendacionCompras.ts.
 *
 * DEPENDE DE: CabeceraPantalla, Segmentado, EsqueletoLista, VacioErp,
 *             TarjetaRecomendacion, lib/recomendacionCompras.ts
 * USADO EN:   app/(erp)/compras/que-comprar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, ClipboardList, PackageCheck, PackageX, ShoppingBag, ShoppingCart, Wallet } from 'lucide-react';
import { useState } from 'react';
import { CabeceraPantalla, type NumeroCabecera } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { Segmentado } from '@/components/erp/Segmentado';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatCurrency';
import {
  agruparPorProveedor,
  agruparPorUrgencia,
  resumenRecomendacion,
  type ProductoRecomendado,
} from '@/lib/recomendacionCompras';
import { RUTA_COMPRAS } from '@/lib/routes';
import { TarjetaRecomendacion } from './TarjetaRecomendacion';

type ModoVista = 'urgencia' | 'proveedor';

interface PantallaRecomendacionProps {
  items: readonly ProductoRecomendado[];
  cantidades: Record<string, number>;
  excluidos: ReadonlySet<string>;
  isLoading: boolean;
  error: string | null;
  onCantidad: (productoId: string, cantidad: number) => void;
  onQuitar: (productoId: string) => void;
  // Solo quien registra compras ve «Comprar ahora».
  puedeComprar: boolean;
  onArmarPedido: (items: readonly ProductoRecomendado[], proveedorId: string | null) => void;
  onComprarAhora: (items: readonly ProductoRecomendado[], proveedorId: string | null) => void;
  onReintentar: () => void;
}

function AccionesGrupo({ nombre, detalle, onPedido, onComprar }: {
  nombre: string; detalle: string; onPedido: () => void; onComprar: (() => void) | null;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-card bg-surface p-3.5 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between md:p-4">
      <div className="min-w-0">
        <h2 className="truncate text-base font-semibold text-dark">{nombre}</h2>
        <p className="tabular text-xs text-muted">{detalle}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="soft" icon={<ShoppingCart size={15} aria-hidden />} onClick={onPedido}>
          Armar pedido
        </Button>
        {onComprar && (
          <Button variant="primary" icon={<ShoppingBag size={15} aria-hidden />} onClick={onComprar}>
            Comprar ahora
          </Button>
        )}
      </div>
    </div>
  );
}

function ListaTarjetas({ items, p }: { items: readonly ProductoRecomendado[]; p: PantallaRecomendacionProps }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((it) => (
        <TarjetaRecomendacion key={it.productoId} item={it}
          cantidad={p.cantidades[it.productoId] ?? it.cantidadSugerida}
          onCantidad={(v) => p.onCantidad(it.productoId, v)} onQuitar={p.onQuitar} />
      ))}
    </ul>
  );
}

function Listado({ p, modo, onModo }: { p: PantallaRecomendacionProps; modo: ModoVista; onModo: (m: ModoVista) => void }) {
  const activos = p.items.filter((it) => !p.excluidos.has(it.productoId));
  if (activos.length === 0) {
    return (
      <VacioErp Icon={PackageCheck} titulo="No hay compras recomendadas por ahora"
        mensaje="Todo tiene existencia por encima de su mínimo. Si algún producto aún no aparece cuando escasea, configurá su existencia mínima desde la ficha del producto." />
    );
  }
  const grupos = modo === 'urgencia' ? agruparPorUrgencia(activos) : null;
  const proveedores = modo === 'proveedor' ? agruparPorProveedor(p.items, p.cantidades, p.excluidos) : null;
  const comprar = (items: readonly ProductoRecomendado[], id: string | null) => (p.puedeComprar ? () => p.onComprarAhora(items, id) : null);
  return (
    <>
      <Segmentado etiqueta="Orden de vista" valor={modo} onCambiar={onModo} opciones={[
        { valor: 'urgencia', texto: 'Por urgencia' },
        { valor: 'proveedor', texto: 'Por proveedor' },
      ]} />
      {grupos && (
        <AccionesGrupo nombre={`Todos los productos (${activos.length})`} detalle="Para separar por proveedor, elegí «Por proveedor»."
          onPedido={() => p.onArmarPedido(activos, null)} onComprar={comprar(activos, null)} />
      )}
      {grupos?.map(({ grupo, items }) => (
        <section key={grupo.clave} className="flex flex-col gap-2.5">
          <div>
            <h2 className="text-base font-semibold text-dark">{grupo.titulo} · {items.length}</h2>
            <p className="text-xs text-muted">{grupo.explicacion}</p>
          </div>
          <ListaTarjetas items={items} p={p} />
        </section>
      ))}
      {proveedores?.map((g) => (
        <section key={g.proveedorNombre} className="flex flex-col gap-2.5">
          <AccionesGrupo nombre={g.proveedorNombre} detalle={`Subtotal estimado: ${formatCurrency(g.subtotalEstimado)}`}
            onPedido={() => p.onArmarPedido(g.items, g.proveedorId)} onComprar={comprar(g.items, g.proveedorId)} />
          <ListaTarjetas items={g.items} p={p} />
        </section>
      ))}
    </>
  );
}

export function PantallaRecomendacion(p: PantallaRecomendacionProps) {
  const [modo, setModo] = useState<ModoVista>('urgencia');
  const res = resumenRecomendacion(p.items, p.cantidades, p.excluidos);
  const numeros: NumeroCabecera[] = [
    { Icon: ClipboardList, valor: String(res.productosSugeridos), texto: res.productosSugeridos === 1 ? 'Producto por comprar' : 'Productos por comprar', onClick: () => setModo('urgencia') },
    { Icon: Wallet, valor: formatCurrency(res.costoEstimado), texto: 'Costo total sugerido', onClick: () => setModo('proveedor') },
    { Icon: AlertTriangle, valor: String(res.agotados), texto: res.agotados === 1 ? 'Agotado' : 'Agotados', alerta: res.agotados > 0, onClick: () => setModo('urgencia') },
  ];

  return (
    <div className="flex flex-col gap-4">
      <CabeceraPantalla volver={{ href: RUTA_COMPRAS, texto: 'Compras' }} Icon={ShoppingCart} titulo="Recomendación de compras"
        frase="Sugerencias calculadas con la existencia por ubicación, las ventas de los últimos 30 días, los mínimos y lo que viene en ruta." numeros={numeros} />
      {p.error && (
        <VacioErp Icon={PackageX} titulo="No pudimos generar la recomendación" mensaje={p.error}
          accion={<Button variant="soft" onClick={p.onReintentar}>Reintentar</Button>} />
      )}
      {!p.error && p.isLoading && p.items.length === 0 && <EsqueletoLista />}
      {!p.error && !(p.isLoading && p.items.length === 0) && <Listado p={p} modo={modo} onModo={setModo} />}
    </div>
  );
}
