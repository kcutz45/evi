/**
 * BloqueRecibidoHoy.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque «Recibido hoy» del Panel real: entregas confirmadas
 *            de hoy (hasta 5) con proveedor completo, número y CifraTabla.
 *
 * POR QUÉ EXISTE: Ronda 17 (puntos 89 y 90): usa RecibidoPanel de
 *            lib/panelBloques.ts sin redefinir tipos.
 *
 * DEPENDE DE: CifraTabla.tsx, MarcoBloquePanel.tsx, lib/panelBloques.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import type { RecibidoPanel } from '@/lib/panelBloques';
import { RUTA_COMPRAS } from '@/lib/routes';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

interface BloqueRecibidoHoyProps {
  recibido: RecibidoPanel;
  ajuste?: ControlesAjusteBloque;
}

export function BloqueRecibidoHoy({ recibido, ajuste }: BloqueRecibidoHoyProps) {
  return (
    <MarcoBloquePanel titulo="Mercadería recibida" detalle="Entregas de proveedores hoy" nombreAccesible="Recibido hoy" enlace={{ href: RUTA_COMPRAS }} ajuste={ajuste}>
      {recibido.entregas.length === 0 ? (
        <p className="text-sm text-muted">Hoy no ha llegado mercadería.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {recibido.entregas.slice(0, 5).map((e) => (
            <li key={e.id} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium leading-snug text-dark">{e.proveedor}</p>
                <p className="font-mono text-xs text-muted">{e.numero ?? 'Sin número'}</p>
              </div>
              <span className="w-28 flex-none text-sm font-semibold text-dark">
                <CifraTabla monto={e.valor} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </MarcoBloquePanel>
  );
}
