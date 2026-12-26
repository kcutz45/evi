/**
 * ResumenCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Resumen: lo que debe, su crédito disponible, lo comprado en el año y sus productos principales.
 *
 * POR QUÉ EXISTE: Responde de un vistazo si conviene fiarle y cuánto vale el cliente.
 *
 * DEPENDE DE: hooks/useComprasCliente.ts, lib/fiado.ts, lib/historialCompras.ts, ListasCuenta
 * USADO EN:   PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useComprasCliente } from '@/hooks/useComprasCliente';
import { enPlural } from '@/lib/catalogo';
import type { CifraFranja } from '@/lib/cifrasDetalle';
import { fechaConAnio } from '@/lib/dates';
import { disponible, estaVencida, sumarMontos, textoCredito } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { productosDeCompras, totalesCompras } from '@/lib/historialCompras';
import type { EstadoCuenta } from '@/types/clientes';
import type { CompraHistorial } from '@/types/historialCompras';
import { ProductosPrincipales } from '../../ficha/ProductosPrincipales';
import { FranjaNumeros } from '../../FranjaNumeros';
import { VentasPendientes } from '../ListasCuenta';

const PRINCIPALES = 5;

function cifrasCuenta(estado: EstadoCuenta, debe: number): CifraFranja[] {
  const c = estado.cliente;
  const vencido = sumarMontos(estado.pendientes.filter((v) => estaVencida(v.vence)).map((v) => v.pendiente));
  const conCredito = c.limite > 0 && !c.bloqueado;
  return [
    { texto: 'Debe', valor: formatCurrency(debe), tono: vencido > 0 ? 'atender' : 'normal', nota: vencido > 0 ? `Vencido: ${formatCurrency(vencido)}` : debe > 0 ? 'Sin vencer' : 'Al día' },
    { texto: 'Crédito disponible', valor: conCredito ? formatCurrency(disponible({ ...c, debe })) : '—', tono: c.bloqueado ? 'atender' : 'normal', nota: textoCredito(c) },
  ];
}

function cifrasCompras(compras: CompraHistorial[] | null, error: string | null): CifraFranja[] {
  const t = totalesCompras(compras ?? []);
  const espera = error ? 'No disponible' : '…';
  return [
    { texto: 'Comprado este año', valor: compras ? formatCurrency(t.total) : espera, nota: compras ? `${t.compras} ${enPlural(t.compras, 'compra')}` : undefined },
    { texto: 'Última compra', valor: !compras ? espera : t.ultima ? fechaConAnio(t.ultima) : 'Ninguna este año' },
  ];
}

function ConCompras({ companyId, estado, debe }: { companyId: string; estado: EstadoCuenta; debe: number }) {
  const c = useComprasCliente(companyId, estado.cliente.id);
  const productos = productosDeCompras(c.data ?? []);
  return (
    <>
      <FranjaNumeros cifras={[...cifrasCuenta(estado, debe), ...cifrasCompras(c.data, c.error)]} etiqueta="Cifras del cliente" />
      {c.error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {c.error}<button type="button" onClick={c.recargar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <VentasPendientes ventas={estado.pendientes} />
        {productos.length > 0 && <ProductosPrincipales titulo="Productos que más lleva" productos={productos} maximo={PRINCIPALES} />}
      </div>
    </>
  );
}

export function ResumenCliente(p: { companyId: string; estado: EstadoCuenta; debe: number }) {
  return (
    <div className="flex flex-col gap-4">
      {/* Sin permiso de ver la caja, la base solo entrega las ventas del turno propio: el historial saldría incompleto. */}
      {p.estado.veMontos ? <ConCompras {...p} /> : (
        <><FranjaNumeros cifras={cifrasCuenta(p.estado, p.debe)} etiqueta="Cifras del cliente" /><VentasPendientes ventas={p.estado.pendientes} /></>
      )}
    </div>
  );
}
