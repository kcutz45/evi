/**
 * ListasNegocio.tsx
 *
 * PROPÓSITO:  Listas cortas del reporte: dónde conviene invertir, mercadería sin ventas,
 *             clientes frecuentes y frecuencia de compra a proveedores.
 * POR QUÉ EXISTE: Son las decisiones que el dueño quiere tomar con el reporte
 *             (26-dic-2026).
 * DEPENDE DE: lib/reporteNegocio.ts, panel/MarcoBloquePanel.tsx
 * USADO EN:   reportes/negocio/ReporteNegocio.tsx
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { enPlural } from '@/lib/catalogo';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { cantidadConUnidad } from '@/lib/panelHoy';
import { cadaCuantosDias, dondeInvertir, type Frecuente, type ReporteNegocio } from '@/lib/reporteNegocio';
import { RUTA_COMPRA_DIRECTA, rutaCliente, rutaProducto, rutaProveedor } from '@/lib/routes';
import { Avatar } from '../../ficha/Avatar';
import { MarcoBloquePanel } from '../../panel/MarcoBloquePanel';

const MAXIMO = 6;

function Renglon({ href, inicio, nombre, detalle, valor, nota }: { href: string; inicio?: ReactNode; nombre: string; detalle: string; valor: string; nota?: string }) {
  return (
    <li>
      <Link href={href} className="-mx-2 flex min-h-12 items-center gap-3 rounded-tile px-2 py-2.5 hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        {inicio}
        <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold text-dark">{nombre}</span><span className="block text-xs text-muted">{detalle}</span></span>
        <span className="flex-none text-right"><span className="tabular block text-sm font-semibold text-dark">{valor}</span>{nota && <span className="block text-xs text-muted">{nota}</span>}</span>
      </Link>
    </li>
  );
}

const Vacia = ({ children }: { children: string }) => <p className="py-6 text-center text-sm text-muted">{children}</p>;

export function DondeInvertir({ r }: { r: ReporteNegocio }) {
  const lista = dondeInvertir(r);
  return (
    <MarcoBloquePanel id="invertir" titulo="Dónde conviene invertir" detalle="Dejan ganancia y su existencia no cubre 15 días" enlace={{ href: RUTA_COMPRA_DIRECTA, texto: 'Comprar' }}>
      {lista.length === 0 ? <Vacia>La existencia cubre las ventas de este período.</Vacia> : (
        <ul className="divide-y divide-line">
          {lista.map(({ p, ganancia, diasDeExistencia: d }) => (
            <Renglon key={p.id} href={rutaProducto(p.id)} nombre={p.producto} valor={formatCurrency(ganancia)} nota="Ganancia"
              detalle={p.existencia <= 0 ? 'Sin existencia' : `Quedan ${cantidadConUnidad(p.existencia, p.unidad)} · ${d < 1 ? 'menos de 1 día' : `alcanza ${d} ${enPlural(d, 'día')}`}`} />
          ))}
        </ul>
      )}
    </MarcoBloquePanel>
  );
}

export function SinVentas({ r }: { r: ReporteNegocio }) {
  const total = r.sin_venta.reduce((t, p) => t + p.valor, 0);
  return (
    <MarcoBloquePanel id="sin-ventas" titulo="Mercadería sin ventas" detalle={r.sin_venta.length > 0 ? `${formatCurrency(total)} detenidos en existencia` : 'En este período'}>
      {r.sin_venta.length === 0 ? <Vacia>Todos los productos con existencia tuvieron ventas.</Vacia> : (
        <ul className="divide-y divide-line">
          {r.sin_venta.slice(0, MAXIMO).map((p) => <Renglon key={p.id} href={rutaProducto(p.id)} nombre={p.producto} detalle={cantidadConUnidad(p.existencia, p.unidad)} valor={formatCurrency(p.valor)} nota="Costo" />)}
        </ul>
      )}
    </MarcoBloquePanel>
  );
}

function frecuencia(f: Frecuente): string {
  const cada = cadaCuantosDias(f);
  return `${cada === null ? 'Sin frecuencia todavía' : cada === 1 ? 'Cada día' : `Cada ${cada} días`} · Última: ${fechaConAnio(f.ultima)}`;
}

export function Frecuentes({ titulo, detalle, lista, tipo }: { titulo: string; detalle: string; lista: Frecuente[]; tipo: 'cliente' | 'proveedor' }) {
  return (
    <MarcoBloquePanel id={tipo === 'cliente' ? 'clientes' : 'proveedores'} titulo={titulo} detalle={detalle}>
      {lista.length === 0 ? <Vacia>Sin compras en este período.</Vacia> : (
        <ul className="divide-y divide-line">
          {lista.slice(0, MAXIMO).map((f) => (
            <Renglon key={f.id} href={tipo === 'cliente' ? rutaCliente(f.id) : rutaProveedor(f.id)} inicio={<Avatar nombre={f.nombre} />}
              nombre={f.nombre} detalle={frecuencia(f)} valor={`${f.veces} ${enPlural(f.veces, 'compra')}`} nota={formatCurrency(f.total)} />
          ))}
        </ul>
      )}
    </MarcoBloquePanel>
  );
}
