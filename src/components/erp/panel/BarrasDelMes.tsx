/**
 * BarrasDelMes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barras de lo vendido cada día del mes, con hoy resaltado.
 *
 * POR QUÉ EXISTE: «¿Cómo viene el mes?» (pedido del cliente, 17-dic-2026)
 *            se lee mejor con barras que con una tabla.
 *
 * DEPENDE DE: components/erp/GraficaBarras.tsx, lib/barras.ts, lib/dates.ts
 * USADO EN:   components/erp/panel/BloqueVentasMes.tsx, components/erp/reportes/ventas/*
 * ---------------------------------------------------------------
 */
import { FRANJAS_MES, mayorBarra } from '@/lib/barras';
import { fechaLarga } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { GraficaBarras } from '../GraficaBarras';

interface BarrasDelMesProps {
  dias: { fecha: string; total: number }[];
  hoy: string;
  alto?: 'bajo' | 'alto';
}

export function BarrasDelMes({ dias, hoy, alto }: BarrasDelMesProps) {
  const mejor = mayorBarra(dias);
  const valores = dias.map((d) => ({
    clave: d.fecha, total: d.total, resaltada: d.fecha === hoy,
    titulo: `${fechaLarga(d.fecha)}: ${formatCurrency(d.total)}`,
  }));
  const resumen = mejor ? `Mejor día: ${fechaLarga(mejor.fecha)}` : 'Sin ventas todavía';
  return (
    <GraficaBarras valores={valores} franjas={FRANJAS_MES} alto={alto} inicio="Día 1" fin={resumen}
      descripcion={`Ventas por día del mes. ${mejor ? `${resumen}, ${formatCurrency(mejor.total)}.` : resumen}`} />
  );
}
