/**
 * PantallaPorPagar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla «Por pagar» (/compras/por-pagar): totales de deuda,
 *            vencido y por vencer esta semana, lista ordenada de
 *            proveedores y hoja «Pagar a …» al tocar Pagar.
 *
 * POR QUÉ EXISTE: Punto 22 de docs/ANTIGRAVITY_TAREAS.md. Cubre estados
 *            de carga, vacío, error con Reintentar y SIN_PERMISO sin
 *            botón de reintento.
 *
 * DEPENDE DE: CabeceraPantalla, EsqueletoLista, EstadoErp, ListaPorPagar,
 *             HojaPagarProveedor, lib/dates.ts, lib/porPagar.ts,
 *             lib/routes.ts
 * USADO EN:   app/(erp)/compras/por-pagar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, CalendarClock, HandCoins, Wallet } from 'lucide-react';
import { useState } from 'react';
import { CabeceraPantalla, type NumeroCabecera } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { Button } from '@/components/ui/Button';
import { hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { TotalesPorPagar } from '@/lib/porPagar';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { DeudaProveedor } from '@/types/porPagar';
import { HojaPagarProveedor } from './HojaPagarProveedor';
import { ListaPorPagar } from './ListaPorPagar';

interface PantallaPorPagarProps {
  companyId: string;
  deudas: DeudaProveedor[];
  totales: TotalesPorPagar;
  isLoading: boolean;
  error: string | null;
  sinPermiso: boolean;
  onAbrir: (id: string) => void;
  onRecargar: () => void;
}

const nada = () => undefined;

function numerosCabecera(t: TotalesPorPagar): NumeroCabecera[] {
  return [
    { Icon: Wallet, valor: formatCurrency(t.debe), texto: 'Debés', onClick: nada },
    { Icon: AlertTriangle, valor: formatCurrency(t.vencido), texto: 'Vencido', alerta: t.vencido > 0, onClick: nada },
    { Icon: CalendarClock, valor: formatCurrency(t.venceEstaSemana), texto: 'Vence esta semana', onClick: nada },
  ];
}

export function PantallaPorPagar({
  companyId, deudas, totales, isLoading, error, sinPermiso, onAbrir, onRecargar,
}: PantallaPorPagarProps) {
  const [aPagar, setAPagar] = useState<DeudaProveedor | null>(null);
  if (sinPermiso) {
    return <EstadoErp tipo="error" titulo="No tenés permiso para ver esto" mensaje={error ?? undefined} />;
  }
  const hoy = hoyGT();
  return (
    <div className="flex flex-col gap-3 md:gap-4 lg:gap-5">
      <CabeceraPantalla volver={{ href: RUTA_COMPRAS, texto: 'Compras' }} Icon={HandCoins} titulo="Por pagar"
        frase="A quién le debés y cuándo vence cada factura." numeros={numerosCabecera(totales)} />
      {isLoading && deudas.length === 0 && <EsqueletoLista />}
      {!isLoading && error && (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
          <p className="font-semibold">{error}</p>
          <Button variant="soft" onClick={onRecargar}>Reintentar</Button>
        </div>
      )}
      {!isLoading && !error && deudas.length === 0 && (
        <p className="rounded-card bg-surface px-6 py-12 text-center text-sm font-medium text-muted ring-1 ring-line">
          No le debés nada a ningún proveedor.
        </p>
      )}
      {!error && deudas.length > 0 && (
        <ListaPorPagar deudas={deudas} hoy={hoy} onAbrir={onAbrir} onPagar={setAPagar} />
      )}
      {aPagar && (
        <HojaPagarProveedor companyId={companyId} proveedorId={aPagar.id} nombre={aPagar.nombre}
          onCerrar={() => setAPagar(null)} onPagado={onRecargar} />
      )}
    </div>
  );
}
