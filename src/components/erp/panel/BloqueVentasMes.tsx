/**
 * BloqueVentasMes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque «Ventas de [mes]» del Panel real: total del mes,
 *            comparación en quetzales contra el mes pasado a esta fecha
 *            y gráfica BarrasDelMes.
 *
 * POR QUÉ EXISTE: Ronda 17 (punto 89): dice el periodo en el título,
 *            reúsa BarrasDelMes y tiene un solo enlace «Ver todo ›».
 *
 * DEPENDE DE: BarrasDelMes.tsx, MarcoBloquePanel.tsx, lib/dates.ts,
 *             lib/panelGadgets.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { nombreDelMes } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { comparacionEnPalabras } from '@/lib/panelGadgets';
import type { VentasHoy } from '@/lib/panelHoy';
import { RUTA_REPORTES_ERP } from '@/lib/routes';
import { BarrasDelMes } from './BarrasDelMes';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

interface BloqueVentasMesProps {
  ventas: VentasHoy;
  fecha: string;
  ajuste?: ControlesAjusteBloque;
}

export function BloqueVentasMes({ ventas, fecha, ajuste }: BloqueVentasMesProps) {
  const mes = nombreDelMes(`${fecha.slice(0, 7)}-01`);
  const cmp = comparacionEnPalabras(ventas.mes, ventas.mes_anterior_a_la_fecha, 'el mes pasado a esta fecha');
  return (
    <MarcoBloquePanel titulo={`Ventas de ${mes}`} nombreAccesible="Ventas del mes" enlace={{ href: RUTA_REPORTES_ERP }} ajuste={ajuste}>
      <div>
        <p className="tabular text-2xl font-semibold leading-tight tracking-tight text-dark">{formatCurrency(ventas.mes)}</p>
        <p className="mt-0.5 text-xs text-muted">
          {cmp.texto}
          {cmp.pct && <span className="ml-1.5 font-semibold text-dark">({cmp.pct})</span>}
        </p>
      </div>
      <BarrasDelMes dias={ventas.dias} hoy={fecha} />
    </MarcoBloquePanel>
  );
}
