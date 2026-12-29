/**
 * ResumenPedidos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La cabecera de Pedidos: el día de hoy en una frase («Hoy le
 *            pedís a 2 y te llega 1»), el botón de nuevo pedido y cuatro
 *            números que llevan a su sección: toca pedir, llega hoy, por
 *            llegar y atrasados.
 *
 * POR QUÉ EXISTE: Lo urgente va arriba y en un solo bloque con el título
 *            (CabeceraPantalla), para que la semana se vea sin bajar
 *            (pedido del usuario, diciembre 2026). Solo pinta.
 *
 * DEPENDE DE: components/erp/CabeceraPantalla.tsx, lib/calendarioPedidos.ts
 * USADO EN:   components/erp/compras/pedidos/CalendarioPedidos.tsx
 * ---------------------------------------------------------------
 */
import { AlarmClock, CalendarClock, ClipboardList, PackageOpen, Plus, Truck } from 'lucide-react';
import Link from 'next/link';
import { ACCION_CABECERA, CabeceraPantalla } from '@/components/erp/CabeceraPantalla';
import { textoDia } from '@/lib/calendarioPedidos';
import { RUTA_COMPRAS, rutaPedidoNuevo } from '@/lib/routes';

export interface NumerosPedidos {
  hoy: string;
  pedir: number;
  llegan: number;
  porLlegar: number;
  atrasados: number;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// «Hoy le pedís a 2 proveedores y te llega 1.»
function frase(n: NumerosPedidos): string {
  const partes = [
    n.pedir > 0 && `corresponde pedir a ${plural(n.pedir, 'proveedor', 'proveedores')}`,
    n.llegan > 0 && `${n.llegan === 1 ? 'llega' : 'llegan'} ${n.llegan}`,
  ].filter(Boolean);
  if (partes.length === 0) return 'Hoy no toca pedir ni recibir.';
  return `Hoy ${partes.join(' y ')}.`;
}

const ir = (id: string) => () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export function ResumenPedidos({ n, puedePedir }: { n: NumerosPedidos; puedePedir: boolean }) {
  const dia = textoDia(n.hoy);
  return (
    <CabeceraPantalla volver={{ href: RUTA_COMPRAS, texto: 'Compras' }} Icon={CalendarClock} titulo="Pedidos"
      detalle={dia.charAt(0).toUpperCase() + dia.slice(1)} frase={frase(n)}
      accion={puedePedir && <Link href={rutaPedidoNuevo()} className={ACCION_CABECERA}><Plus size={18} aria-hidden /> Nuevo pedido</Link>}
      numeros={[
        { Icon: ClipboardList, valor: String(n.pedir), texto: 'Por pedir hoy', onClick: ir('hoy') },
        { Icon: Truck, valor: String(n.llegan), texto: 'Entregas hoy', onClick: ir('hoy') },
        { Icon: PackageOpen, valor: String(n.porLlegar), texto: 'Pedidos abiertos', onClick: ir('por-llegar') },
        { Icon: AlarmClock, valor: String(n.atrasados), texto: n.atrasados === 1 ? 'Atrasado' : 'Atrasados', alerta: n.atrasados > 0, onClick: ir('por-llegar') },
      ]} />
  );
}
