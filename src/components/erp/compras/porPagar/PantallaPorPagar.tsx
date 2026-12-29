/**
 * PantallaPorPagar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla «Créditos activos» (/compras/por-pagar): cuánto se debe, vencido y por vencer, vista por
 *            proveedor o por vencimiento, y la hoja de pago.
 *
 * POR QUÉ EXISTE: Punto 22 de docs/ANTIGRAVITY_TAREAS.md; separada de las compras el 28-dic-2026
 *            (docs/PROPUESTA_COMPRAS.md): es el único lugar donde se ve y se paga la deuda.
 *
 * DEPENDE DE: CabeceraPantalla, ListaPorPagar, ListaCreditos, HojaPagarProveedor, lib/porPagar.ts
 * USADO EN:   app/(erp)/compras/por-pagar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { AlertTriangle, CalendarClock, HandCoins, ReceiptText, Wallet } from 'lucide-react';
import { useState } from 'react';
import { CabeceraPantalla, type NumeroCabecera } from '@/components/erp/CabeceraPantalla';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { Segmentado } from '@/components/erp/Segmentado';
import { VacioErp } from '@/components/erp/VacioErp';
import type { useLoQueDebo } from '@/hooks/usePorPagar';
import { hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { CreditoAPagar } from '@/lib/pagoProveedor';
import type { TotalesPorPagar } from '@/lib/porPagar';
import { RUTA_INICIO } from '@/lib/routes';
import { PestanasProveedores } from '../PestanasProveedores';
import { HojaPagarProveedor } from './HojaPagarProveedor';
import { ListaCreditos } from './ListaCreditos';
import { ListaPorPagar } from './ListaPorPagar';

type Vista = 'proveedor' | 'vencimiento';
interface APagar { id: string; nombre: string; credito?: CreditoAPagar }

interface PantallaPorPagarProps {
  companyId: string;
  deuda: ReturnType<typeof useLoQueDebo>;
  onAbrir: (id: string) => void;
}

function numerosCabecera(t: TotalesPorPagar, creditos: number, verVencimientos: () => void): NumeroCabecera[] {
  return [
    { Icon: Wallet, valor: formatCurrency(t.debe), texto: 'Saldo por pagar' },
    { Icon: AlertTriangle, valor: formatCurrency(t.vencido), texto: 'Vencido', alerta: t.vencido > 0, onClick: verVencimientos },
    { Icon: CalendarClock, valor: formatCurrency(t.venceEstaSemana), texto: 'Vence esta semana', onClick: verVencimientos },
    { Icon: ReceiptText, valor: String(creditos), texto: creditos === 1 ? 'Compra con saldo' : 'Compras con saldo', onClick: verVencimientos },
  ];
}

function Listas({ p, vista, onVista, onPagar }: { p: PantallaPorPagarProps; vista: Vista; onVista: (v: Vista) => void; onPagar: (a: APagar) => void }) {
  const { deudas, creditos } = p.deuda.data;
  const hoy = hoyGT();
  const nombres = new Map(deudas.map((d) => [d.id, d.nombre]));
  return (
    <>
      <Segmentado etiqueta="Cómo ver lo que debe" valor={vista} onCambiar={onVista} opciones={[
        { valor: 'proveedor', texto: `Por proveedor (${deudas.length})` }, { valor: 'vencimiento', texto: `Por vencimiento (${creditos.length})` },
      ]} />
      {vista === 'proveedor'
        ? <ListaPorPagar deudas={deudas} hoy={hoy} onAbrir={p.onAbrir} onPagar={onPagar} />
        : <ListaCreditos creditos={creditos} nombres={nombres} hoy={hoy}
          onPagar={(c) => onPagar({ id: c.proveedorId, nombre: nombres.get(c.proveedorId) ?? 'proveedor', credito: c })} />}
    </>
  );
}

export function PantallaPorPagar(p: PantallaPorPagarProps) {
  const { data, totales, isLoading, error, sinPermiso, recargar } = p.deuda;
  const [aPagar, setAPagar] = useState<APagar | null>(null);
  const [vista, setVista] = useState<Vista>('proveedor');
  if (sinPermiso) return <EstadoErp tipo="error" titulo="No tiene permiso para ver esto" mensaje={error ?? undefined} />;
  const hay = data.deudas.length > 0;
  return (
    <div className="flex flex-col gap-3.5">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={HandCoins} titulo="Créditos activos"
        frase="Lo que debe a sus proveedores." numeros={hay ? numerosCabecera(totales, data.creditos.length, () => setVista('vencimiento')) : []} />
      <PestanasProveedores />
      {isLoading && !hay && <EsqueletoLista />}
      {!isLoading && error && <EstadoErp tipo="error" titulo="No fue posible cargar lo que debe" mensaje={error} onReintentar={recargar} />}
      {!isLoading && !error && !hay && <VacioErp Icon={HandCoins} mensaje="No le debe nada a ningún proveedor." />}
      {!error && hay && <Listas p={p} vista={vista} onVista={setVista} onPagar={setAPagar} />}
      {aPagar && (
        <HojaPagarProveedor companyId={p.companyId} proveedorId={aPagar.id} nombre={aPagar.nombre} credito={aPagar.credito}
          onCerrar={() => setAPagar(null)} onPagado={recargar} />
      )}
    </div>
  );
}
