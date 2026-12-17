/**
 * PantallaEnCamino.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «En camino»: los pedidos abiertos agrupados en atrasados,
 *            llegan hoy, esta semana y más adelante, cada uno con su
 *            seguimiento. Con carga, vacío y error.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) un módulo aparte para lo
 *            que viene en tránsito; Pedidos queda para armar y mandar.
 *
 * DEPENDE DE: hooks/usePedidos.ts (vía props), lib/enCamino.ts,
 *             components/erp/CabeceraPantalla.tsx, SeguimientoPedido.tsx
 * USADO EN:   app/(erp)/compras/en-camino/page.tsx
 * ---------------------------------------------------------------
 */
import { AlertTriangle, CalendarClock, PackageX, Truck } from 'lucide-react';
import Link from 'next/link';
import { CabeceraPantalla } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import type { usePedidos } from '@/hooks/usePedidos';
import { agruparEnCamino, TITULO_GRUPO } from '@/lib/enCamino';
import { formatCurrency } from '@/lib/formatCurrency';
import { valorPedido } from '@/lib/pedidos';
import { RUTA_COMPRAS, RUTA_QUE_COMPRAR } from '@/lib/routes';
import { SeguimientoPedido } from './SeguimientoPedido';

interface PantallaEnCaminoProps {
  pedidos: ReturnType<typeof usePedidos>;
  puedeRecibir: boolean;
  // Solo quien hace pedidos ve el enlace a Recomendación de compras (el Cajero vería «Tu rol no hace pedidos»).
  puedePedir: boolean;
}

export function PantallaEnCamino({ pedidos, puedeRecibir, puedePedir }: PantallaEnCaminoProps) {
  const grupos = agruparEnCamino(pedidos.data, pedidos.hoy);
  const valor = pedidos.abiertos.reduce((t, p) => t + valorPedido(p), 0);
  const irA = (id: string) => () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const cabecera = (
    <CabeceraPantalla volver={{ href: RUTA_COMPRAS, texto: 'Compras' }} Icon={Truck} titulo="En ruta"
      frase="Compras y pedidos en tránsito hacia tienda o bodega, del más próximo al último."
      numeros={[
        { Icon: Truck, valor: String(pedidos.abiertos.length), texto: `en ruta · ${formatCurrency(valor)}`, onClick: irA('grupo-hoy') },
        { Icon: AlertTriangle, valor: String(pedidos.atrasados), texto: 'atrasados', alerta: pedidos.atrasados > 0, onClick: irA('grupo-atrasados') },
      ]} />
  );
  if (pedidos.error) {
    return <>{cabecera}<VacioErp Icon={PackageX} titulo="No pudimos cargar los pedidos" mensaje={pedidos.error}
      accion={<Button variant="soft" onClick={pedidos.recargar}>Reintentar</Button>} /></>;
  }
  if (pedidos.isLoading && pedidos.data.length === 0) return <>{cabecera}<EsqueletoLista /></>;
  return (
    <div className="flex flex-col gap-5">
      {cabecera}
      {grupos.length === 0 && (
        <VacioErp Icon={CalendarClock} titulo="No hay compras en ruta" mensaje="Cuando registrés un pedido o una compra en tránsito, aquí ves cuándo llega."
          accion={puedePedir && <Link href={RUTA_QUE_COMPRAR} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-primary-dark underline-offset-2 hover:underline lg:min-h-0">Ver recomendación de compras</Link>} />
      )}
      {grupos.map((g) => (
        <section key={g.grupo} id={`grupo-${g.grupo}`} aria-labelledby={`titulo-${g.grupo}`} className="flex scroll-mt-20 flex-col gap-2.5">
          <h2 id={`titulo-${g.grupo}`} className="text-sm font-medium text-muted">{TITULO_GRUPO[g.grupo]} · {g.pedidos.length}</h2>
          <ul className="grid gap-3 xl:grid-cols-2">
            {g.pedidos.map((p) => (
              <SeguimientoPedido key={p.id} pedido={p} hoy={pedidos.hoy} porVariante={pedidos.porVariante} puedeRecibir={puedeRecibir} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
