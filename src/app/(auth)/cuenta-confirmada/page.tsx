/**
 * page.tsx (/cuenta-confirmada)
 * ---------------------------------------------------------------
 * PROPÓSITO: Destino del enlace del correo de registro: cuenta confirmada
 *            o enlace vencido.
 *
 * POR QUÉ EXISTE: Quien confirma debe saber que ya puede ingresar.
 *
 * USADO EN:   app/auth/confirm/route.ts (RUTA_CUENTA_CONFIRMADA)
 * ---------------------------------------------------------------
 */
import type { Metadata } from 'next';
import { CuentaConfirmada } from '@/components/auth/CuentaConfirmada';
import { EnlaceVencido } from '@/components/auth/EnlaceVencido';

export const metadata: Metadata = { title: 'Confirmación de cuenta — EVI' };

export default function CuentaConfirmadaPage({ searchParams }: { searchParams: { enlace?: string } }) {
  return searchParams.enlace === 'vencido' ? <EnlaceVencido /> : <CuentaConfirmada />;
}
