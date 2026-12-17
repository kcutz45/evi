/**
 * ListaQueComprar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla «Qué comprar»: lo que está bajo el mínimo, con lo
 *            que falta pedir arriba y lo que ya viene en camino abajo, y
 *            el botón para armar el pedido con lo marcado.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ir al proveedor con la
 *            lista de lo que hace falta en bodega, como vista previa de la
 *            compra. El pedido se arma con un toque y se revisa después.
 *
 * DEPENDE DE: hooks/useQueComprar.ts (vía props), components/erp/CabeceraPantalla.tsx,
 *             components/erp/compras/queComprar/FilaQueComprar.tsx
 * USADO EN:   app/(erp)/compras/que-comprar/page.tsx
 * ---------------------------------------------------------------
 */
import { ClipboardList, PackageX, ShoppingCart, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CabeceraPantalla } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import type { useQueComprar } from '@/hooks/useQueComprar';
import { RUTA_COMPRAS, RUTA_INVENTARIO } from '@/lib/routes';
import { FilaQueComprar } from './FilaQueComprar';

type Datos = ReturnType<typeof useQueComprar>;
type Filtro = 'pedir' | 'camino';

function Lista({ q, filtro }: { q: Datos; filtro: Filtro }) {
  const filas = q.lista.filter((x) => (filtro === 'pedir' ? x.falta > 0 : x.falta === 0));
  if (filas.length === 0) {
    return <VacioErp compacto Icon={filtro === 'pedir' ? ClipboardList : Truck}
      mensaje={filtro === 'pedir' ? 'Los productos con existencia baja ya están incluidos en pedidos abiertos.' : 'Ningún producto de esta lista viene en ruta.'} />;
  }
  return (
    <ul className="flex flex-col gap-2">
      {filas.map((x) => (
        <FilaQueComprar key={x.producto.id} x={x} cantidad={q.cantidadDe(x.producto.id, x.sugerido)}
          marcado={q.marcado(x.producto.id, x.sugerido)}
          onCantidad={(t) => q.escribir(x.producto.id, t)} onAlternar={() => q.alternar(x.producto.id, x.sugerido)} />
      ))}
    </ul>
  );
}

// Abajo en celular (sobre la barra de navegación); al final de la lista en PC.
function ArmarPedido({ href, n }: { href: string; n: number }) {
  return (
    <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-surface/95 p-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
      <Link href={href}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-tile bg-fuerte px-5 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:inline-flex lg:w-auto">
        <ShoppingCart size={18} aria-hidden /> Armar pedido con {n} producto{n === 1 ? '' : 's'}
      </Link>
    </div>
  );
}

export function ListaQueComprar({ q }: { q: Datos }) {
  const [filtro, setFiltro] = useState<Filtro>('pedir');
  const porPedir = q.lista.filter((x) => x.falta > 0).length;
  const enCamino = q.lista.length - porPedir;
  const cabecera = (
    <CabeceraPantalla volver={{ href: RUTA_COMPRAS, texto: 'Compras' }} Icon={ShoppingCart} titulo="Recomendación de compras"
      frase="Productos con existencia baja en bodega y tienda, descontando lo que ya viene en ruta."
      numeros={[
        { Icon: ClipboardList, valor: String(porPedir), texto: 'por solicitar', alerta: porPedir > 0, onClick: () => setFiltro('pedir') },
        { Icon: Truck, valor: String(enCamino), texto: 'en ruta', onClick: () => setFiltro('camino') },
      ]} />
  );
  if (q.error) {
    return <>{cabecera}<VacioErp Icon={PackageX} titulo="No pudimos armar la lista" mensaje={q.error}
      accion={<Button variant="soft" onClick={q.recargar}>Reintentar</Button>} /></>;
  }
  if (q.isLoading && q.lista.length === 0) return <>{cabecera}<EsqueletoLista /></>;
  return (
    <div className="flex flex-col gap-4 pb-24 lg:pb-0">
      {cabecera}
      {q.lista.length === 0 ? (
        <VacioErp Icon={ClipboardList} titulo="Nada bajo el mínimo"
          mensaje="Todo tiene existencia por encima de su mínimo. Si algún producto requiere mínimo, configuralo en su ficha."
          accion={<Link href={RUTA_INVENTARIO} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-primary-dark underline-offset-2 hover:underline lg:min-h-0">Ver inventario</Link>} />
      ) : (
        <>
          <h2 className="text-sm font-medium text-muted">{filtro === 'pedir' ? 'Por solicitar' : 'Ya vienen en ruta'}</h2>
          <Lista q={q} filtro={filtro} />
        </>
      )}
      {q.hrefPedido && <ArmarPedido href={q.hrefPedido} n={q.elegidos.length} />}
    </div>
  );
}
