/**
 * BloqueMasVendido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque «Lo más vendido · hoy» (hasta 5 productos) con
 *            nombre completo (máx. 2 líneas), unidades y CifraTabla.
 *
 * POR QUÉ EXISTE: Ronda 17 (punto 89): aclara el periodo («hoy») y usa
 *            alineación contable en la columna de montos.
 *
 * DEPENDE DE: CifraTabla.tsx, MarcoBloquePanel.tsx, lib/panelHoy.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { cantidadConUnidad, type VentasHoy } from '@/lib/panelHoy';
import { RUTA_REPORTES_ERP } from '@/lib/routes';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

interface BloqueMasVendidoProps {
  top: VentasHoy['top'];
  ajuste?: ControlesAjusteBloque;
}

export function BloqueMasVendido({ top, ajuste }: BloqueMasVendidoProps) {
  const primeros = top.slice(0, 5);
  return (
    <MarcoBloquePanel titulo="Lo más vendido · hoy" nombreAccesible="Lo más vendido hoy" enlace={{ href: RUTA_REPORTES_ERP }} ajuste={ajuste}>
      {primeros.length === 0 ? (
        <p className="text-sm text-muted">Todavía no hay ventas hoy.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-line">
          {primeros.map((t, i) => (
            <li key={t.producto} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
              <span className="mt-0.5 grid size-6 flex-none place-items-center rounded-full bg-light text-xs font-semibold text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-medium leading-snug text-dark">{t.producto}</span>
                <span className="block text-xs text-muted">{cantidadConUnidad(t.unidades, t.unidad)}</span>
              </span>
              <span className="w-28 flex-none text-sm font-semibold text-dark">
                <CifraTabla monto={t.total} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </MarcoBloquePanel>
  );
}
