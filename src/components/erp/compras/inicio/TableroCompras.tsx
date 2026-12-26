/**
 * TableroCompras.tsx
 *
 * PROPÓSITO:  Resumen de compras: cuánto se compró, cuánto está a crédito, qué viene en
 *             ruta, la gráfica por mes, a quién se le compra y las últimas entregas.
 * POR QUÉ EXISTE: Antes repetía los accesos de la barra lateral (por pagar, proveedores,
 *             compras registradas); el dueño pidió un resumen propio (26-dic-2026).
 * DEPENDE DE: lib/tableroCompras.ts, components/erp/graficas/*, TablaEntregas.tsx
 * USADO EN:   app/(erp)/compras/page.tsx
 */
'use client';

import { FileWarning, HandCoins, ShoppingCart, Truck, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useFormaWidget } from '@/hooks/useFormaWidget';
import type { ResumenEnRuta } from '@/lib/comprasEnRuta';
import { enPlural } from '@/lib/catalogo';
import { etiquetaDeMes, inicioDeMesGT, nombreDelMes } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { TotalesPorPagar } from '@/lib/porPagar';
import { resumenRecepciones } from '@/lib/resumenRecepciones';
import { RUTA_COMPRA_DIRECTA } from '@/lib/routes';
import { cambioContraMesPasado, comprasPorMes, comprasPorProveedor, MESES_TABLERO } from '@/lib/tableroCompras';
import type { Recepcion } from '@/types/compras';
import { ACCION_CABECERA } from '../../CabeceraPantalla';
import { EsqueletoLista } from '../../EsqueletoLista';
import { EstadoErp } from '../../EstadoErp';
import { GraficaDias } from '../../graficas/GraficaDias';
import { Reparto } from '../../graficas/Reparto';
import { MarcoBloquePanel } from '../../panel/MarcoBloquePanel';
import { TarjetasCifra, type CifraResumen } from '../../TarjetaCifra';
import { TablaEntregas } from './TablaEntregas';

const LETRAS_MES = 3;
const mesCorto = (fecha: string) => nombreDelMes(fecha).slice(0, LETRAS_MES).toLowerCase();

interface TableroComprasProps {
  recepciones: Recepcion[];
  // null: el rol no ve lo que se debe.
  porPagar: TotalesPorPagar | null;
  enRuta: ResumenEnRuta;
  nombres: ReadonlyMap<string, string>;
  isLoading: boolean;
  error: string | null;
  puedeComprar: boolean;
  puedeFacturar: boolean;
  onReintentar: () => void;
}

function cifras(p: TableroComprasProps, cambio: number | null): CifraResumen[] {
  const r = resumenRecepciones(p.recepciones);
  const { enRuta, porPagar } = p;
  return [
    { titulo: 'Comprado este mes', valor: formatCurrency(r.mes), detalle: `${r.nMes} ${enPlural(r.nMes, 'entrega')}`, Icon: Wallet,
      marca: cambio === null ? undefined : { texto: `${cambio >= 0 ? '↑' : '↓'} ${Math.abs(cambio)}%`, tono: 'neutro' } },
    ...(porPagar ? [{ titulo: 'Compras a crédito', valor: formatCurrency(porPagar.debe), Icon: HandCoins,
      detalle: porPagar.debe > 0 ? `Vence esta semana: ${formatCurrency(porPagar.venceEstaSemana)}` : 'Sin saldo pendiente',
      marca: porPagar.vencido > 0 ? { texto: 'Vencido', tono: 'aviso' as const } : undefined }] : []),
    { titulo: 'En ruta', valor: formatCurrency(enRuta.montoTotal), detalle: `${enRuta.totalCompras} ${enPlural(enRuta.totalCompras, 'pedido')} por recibir`, Icon: Truck,
      marca: enRuta.atrasadas > 0 ? { texto: `${enRuta.atrasadas} ${enPlural(enRuta.atrasadas, 'atrasado')}`, tono: 'aviso' } : undefined },
    { titulo: 'Sin comprobante', valor: formatCurrency(r.falta), detalle: r.nFalta > 0 ? `${r.nFalta} ${enPlural(r.nFalta, 'entrega')} por registrar` : 'Todo registrado', Icon: FileWarning },
  ];
}

function Contenido(p: TableroComprasProps) {
  const mes = useFormaWidget('compras-mes', ['barras', 'linea']);
  const reparto = useFormaWidget('compras-proveedor', ['circulo', 'barras', 'lista']);
  const meses = comprasPorMes(p.recepciones);
  const partes = comprasPorProveedor(p.recepciones).map((x) => ({ id: x.id, nombre: x.nombre, monto: x.monto, detalle: `${x.entregas} ${enPlural(x.entregas, 'entrega')}` }));
  return (
    <>
      <TarjetasCifra etiqueta="Cifras de compras" cifras={cifras(p, cambioContraMesPasado(meses))} />
      {partes.length > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <MarcoBloquePanel titulo="Compras por mes" detalle={`Últimos ${MESES_TABLERO} meses`} forma={mes}>
            <GraficaDias dias={meses} hoy={inicioDeMesGT()} forma={mes.forma === 'linea' ? 'linea' : 'barras'} nombre="Compras por mes" corto={mesCorto} largo={etiquetaDeMes} />
          </MarcoBloquePanel>
          <MarcoBloquePanel titulo="A quién le compra" detalle={`Últimos ${MESES_TABLERO} meses`} forma={reparto}>
            <Reparto partes={partes} forma={reparto.forma} />
          </MarcoBloquePanel>
        </div>
      )}
      <TablaEntregas recepciones={p.recepciones} nombres={p.nombres} puedeFacturar={p.puedeFacturar} />
    </>
  );
}

export function TableroCompras(p: TableroComprasProps) {
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 text-xl md:text-2xl font-semibold tracking-tight">Resumen de compras</h1>
        {p.puedeComprar && <Link href={RUTA_COMPRA_DIRECTA} className={ACCION_CABECERA}><ShoppingCart size={16} aria-hidden /> Comprar</Link>}
      </header>
      {p.error ? <EstadoErp tipo="error" titulo="No fue posible cargar las compras" mensaje={p.error} onReintentar={p.onReintentar} />
        : p.isLoading && p.recepciones.length === 0 ? <EsqueletoLista /> : <Contenido {...p} />}
    </div>
  );
}
