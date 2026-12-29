/**
 * PasosPractica.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los campos de cada paso de la práctica, con la cuenta que
 *            explica qué pasa: costo por unidad, existencias, vuelto.
 *
 * POR QUÉ EXISTE: Cada paso usa lo escrito en el anterior; así se ve cómo
 *            se conectan productos, compras, caja y ventas.
 *
 * DEPENDE DE: lib/practica.ts, components/erp/SeccionErp.tsx
 * USADO EN:   components/erp/guia/practica/PantallaPractica.tsx
 * ---------------------------------------------------------------
 */
import { Package, ShoppingCart, Truck, Wallet, Warehouse, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/Input';
import { formatCosto, formatCurrency } from '@/lib/formatCurrency';
import { cuentasPractica, type CampoPractica, type DatosPractica, type ErroresPractica } from '@/lib/practica';
import { SeccionErp } from '../../SeccionErp';

export interface PasoPracticaProps {
  datos: DatosPractica;
  errores: ErroresPractica;
  ejemplo: DatosPractica;
  onCambiar: (campo: CampoPractica, valor: string) => void;
}

interface CampoDePaso { campo: CampoPractica; label: string; tipo?: 'monto' | 'cantidad' }
interface PasoDef { Icon: LucideIcon; titulo: string; ayuda: string; campos: CampoDePaso[] }

const PASOS: PasoDef[] = [
  { Icon: Package, titulo: 'Registre un producto', ayuda: 'Lo compra por caja y lo vende por unidad.', campos: [
    { campo: 'producto', label: 'Nombre del producto' }, { campo: 'trae', label: 'Unidades que contiene la caja', tipo: 'cantidad' },
    { campo: 'costoCaja', label: 'Costo de la caja', tipo: 'monto' }, { campo: 'precio', label: 'Precio de venta por unidad', tipo: 'monto' }] },
  { Icon: Truck, titulo: 'Agregue un proveedor', ayuda: 'Empresa que suministra la mercadería.', campos: [{ campo: 'proveedor', label: 'Nombre del proveedor' }] },
  { Icon: Warehouse, titulo: 'Registre una compra', ayuda: 'Al guardar una compra, la mercadería se registra en el inventario.', campos: [{ campo: 'cajas', label: 'Cajas que compró', tipo: 'cantidad' }] },
  { Icon: Wallet, titulo: 'Abra la caja', ayuda: 'Se abre al iniciar el día. Sin caja abierta no se puede vender.', campos: [{ campo: 'fondo', label: 'Efectivo con el que inicia', tipo: 'monto' }] },
  { Icon: ShoppingCart, titulo: 'Realice una venta', ayuda: 'Elija la cantidad e ingrese el efectivo recibido.', campos: [
    { campo: 'vendidas', label: 'Unidades que vende', tipo: 'cantidad' }, { campo: 'recibido', label: 'Efectivo recibido', tipo: 'monto' }] },
];

export const camposDelPaso = (paso: number): CampoPractica[] => PASOS[paso]?.campos.map((c) => c.campo) ?? [];

export function CuentaPractica({ filas }: { filas: { texto: string; valor: ReactNode; fuerte?: boolean }[] }) {
  return (
    <dl className="flex flex-col gap-2 rounded-tile bg-primary-soft px-4 py-3 text-sm motion-safe:animate-sube">
      {filas.map((f) => (
        <div key={f.texto} className="flex flex-wrap items-baseline justify-between gap-x-4">
          <dt className="text-muted">{f.texto}</dt>
          <dd className={f.fuerte ? 'tabular text-lg font-semibold text-dark' : 'tabular font-semibold text-dark'}>{f.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

// null: todavía falta escribir algo para poder hacer la cuenta.
function cuentaDelPaso(paso: number, d: DatosPractica) {
  const c = cuentasPractica(d);
  if (paso === 0 && c.costoUnidad > 0) {
    return [{ texto: 'Costo por unidad', valor: formatCosto(c.costoUnidad) },
      ...(c.precio > 0 ? [{ texto: 'Ganancia por unidad', valor: formatCurrency(c.gananciaUnidad), fuerte: true }] : [])];
  }
  if (paso === 2 && c.entraron > 0) {
    return [{ texto: `Total a pagar a ${d.proveedor}`, valor: formatCurrency(c.compra) }, { texto: 'Entran al inventario', valor: `${c.entraron} unidades`, fuerte: true }];
  }
  if (paso === 4 && c.venta > 0) {
    return [{ texto: 'Total a cobrar', valor: formatCurrency(c.venta), fuerte: true }, ...(d.recibido && c.vuelto >= 0 ? [{ texto: 'Vuelto', valor: formatCurrency(c.vuelto) }] : [])];
  }
  return null;
}

export function PasoPractica({ paso, datos, errores, ejemplo, onCambiar }: PasoPracticaProps & { paso: number }) {
  const def = PASOS[paso];
  if (!def) return null;
  const cuenta = cuentaDelPaso(paso, datos);
  const disponibles = cuentasPractica(datos).entraron;
  return (
    <SeccionErp Icon={def.Icon} titulo={def.titulo} ayuda={def.ayuda}>
      {paso > 1 && paso !== 3 && (
        <p className="rounded-tile bg-light px-4 py-3 text-sm"><span className="font-semibold">{datos.producto}</span>
          <span className="text-muted"> · {paso === 2 ? `Caja de ${datos.trae}` : `${formatCurrency(cuentasPractica(datos).precio)} · ${disponibles} disponibles`}</span></p>
      )}
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
        {def.campos.map(({ campo, label, tipo }) => (
          <Input key={campo} label={label} inputMode={tipo === 'monto' ? 'decimal' : tipo === 'cantidad' ? 'numeric' : undefined}
            icon={tipo === 'monto' ? <span className="text-sm font-semibold">Q</span> : undefined} placeholder={`Ej. ${ejemplo[campo]}`}
            maxLength={80} value={datos[campo]} error={errores[campo]} onChange={(e) => onCambiar(campo, e.target.value)} />
        ))}
      </div>
      {cuenta && <CuentaPractica filas={cuenta} />}
    </SeccionErp>
  );
}
