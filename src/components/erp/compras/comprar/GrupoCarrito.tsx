/**
 * GrupoCarrito.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto de la compra con un renglón por presentación, los botones para agregar otra y el total en unidades.
 *
 * POR QUÉ EXISTE: Comprar 2 cajas y 5 sueltas del mismo producto es común; verlo junto evita confusiones.
 *
 * DEPENDE DE: FilaCarrito, recepcion/FilaRecepcion, lib/carritoCompra.ts
 * USADO EN:   components/erp/compras/comprar/PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 */
import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { contenidoDe, presentacionesLibres, totalDelGrupo, type GrupoLineas } from '@/lib/carritoCompra';
import { nombrePresentable } from '@/lib/catalogo';
import type { UltimaCompra } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { FilaRecepcion } from '../recepcion/FilaRecepcion';
import { BonificacionCarrito } from './BonificacionCarrito';
import { FilaCarrito } from './FilaCarrito';

interface GrupoCarritoProps {
  grupo: GrupoLineas;
  producto: Producto;
  productos: Producto[];
  forma: FormaLineas & { proveedorId: string };
  precios: UltimaCompra[];
}

function Renglon({ l, seguido, otras, producto, productos, forma, precios }: Omit<GrupoCarritoProps, 'grupo'> & { l: LineaRecepcion; seguido: boolean; otras: ReactNode }) {
  const falta = forma.marcar ? forma.faltas.get(l.clave) ?? null : null;
  const avisos = forma.avisos.get(l.clave) ?? [];
  if (forma.abierta !== l.clave) {
    return (
      <FilaCarrito linea={l} producto={producto} seguido={seguido} otras={otras} proveedorId={forma.proveedorId} precios={precios} falta={falta} hayAviso={avisos.length > 0}
        onAbrir={() => forma.abrir(l.clave)} onCantidad={(cantidad) => forma.cambiar(l.clave, { cantidad })} onQuitar={() => forma.quitar(l.clave)}
        onCosto={(costo) => forma.cambiar(l.clave, { costo })} bonificacion={<BonificacionCarrito linea={l} producto={producto} productos={productos} forma={forma} />} />
    );
  }
  return (
    <FilaRecepcion linea={l} producto={producto} productos={productos} falta={falta} avisos={avisos} abierta
      onAbrir={() => forma.abrir(l.clave)} onCerrar={() => forma.abrir(null)}
      onCambiar={(c) => forma.cambiar(l.clave, c)} onQuitar={() => forma.quitar(l.clave)}
      onAgregarBonificacion={(p, pres, sabor) => forma.agregarBonificacion(l.clave, p, pres, sabor)}
      onCambiarBonificacion={(b, c) => forma.cambiarBonificacion(l.clave, b, c)}
      onQuitarBonificacion={(b) => forma.quitarBonificacion(l.clave, b)} />
  );
}

function OtrasPresentaciones({ producto, lineas, forma }: Pick<GrupoCarritoProps, 'producto' | 'forma'> & { lineas: LineaRecepcion[] }) {
  const libres = presentacionesLibres(producto, lineas);
  const ultima = lineas[lineas.length - 1];
  if (!ultima || libres.length === 0) return null;
  return (
    <div className="order-2 ml-auto flex flex-wrap gap-1.5 md:order-1 md:ml-0">
      {libres.map((x) => {
        const contenido = contenidoDe(producto, x);
        const texto = `Agregar también en ${nombrePresentable(x.nombre)}${contenido ? ` (${contenido})` : ''}`;
        return (
          <button key={x.id} type="button" onClick={() => forma.otraPresentacion(ultima.clave, x.id)} aria-label={`${texto}: ${producto.nombre}`} title={texto}
            className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary-soft px-3 text-xs font-semibold text-primary hover:ring-1 hover:ring-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-8">
            <Plus size={14} aria-hidden /> {nombrePresentable(x.nombre)}
          </button>
        );
      })}
    </div>
  );
}

export function GrupoCarrito({ grupo, ...resto }: GrupoCarritoProps) {
  const { producto, forma } = resto;
  const { lineas } = grupo;
  const ultima = lineas[lineas.length - 1];
  const otras = <OtrasPresentaciones producto={producto} lineas={lineas} forma={forma} />;
  return (
    <li>
      <ul aria-label={producto.nombre}>
        {lineas.map((l, i) => <Renglon key={l.clave} l={l} seguido={i > 0} otras={l === ultima ? otras : null} {...resto} />)}
      </ul>
      {/* Con el renglón abierto para editar, los botones van debajo. */}
      {ultima?.clave === forma.abierta && <div className="flex py-2 [&>div]:ml-0">{otras}</div>}
      {lineas.length > 1 && <p className="tabular pb-2 pl-14 text-xs text-muted">Total: <span className="font-semibold text-dark">{totalDelGrupo(producto, lineas)}</span></p>}
    </li>
  );
}
