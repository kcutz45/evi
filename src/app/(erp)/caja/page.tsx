/**
 * page.tsx (/caja)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo de Caja de la empresa activa: turno actual (abrir,
 *            gestión de efectivo, cerrar a ciegas, ventas), pestaña de
 *            turnos y arqueos, transferencias por confirmar y cuentas y
 *            bancos, según permiso.
 *
 * POR QUÉ EXISTE: Une la empresa activa y hooks/useCaja.ts con
 *            PantallaCaja (docs/ERP_VENTAS.md, partes B y E).
 *
 * USADO EN:   ruta /caja (RUTA_CAJA)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { PantallaCaja } from '@/components/erp/caja/turno/PantallaCaja';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCaja } from '@/hooks/useCaja';
import { useTransferencias } from '@/hooks/useTransferencias';
import { totalConteo } from '@/lib/conteoCaja';
import { editaCuentas } from '@/lib/cuentasDinero';
import { cobraAbonos } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { MovimientoCajaValido } from '@/lib/movimientoCaja';
import { RUTA_VENDER } from '@/lib/routes';
import { puedeAnularVenta, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { Conteo } from '@/types/ventas';

interface CajaProps {
  companyId: string;
  empresa: EmpresaTicket;
  verCuentas: boolean;
  verTurnos: boolean;
  puedeAnular: boolean;
  puedeCobrar: boolean;
  esDueno: boolean;
}

function Caja({ companyId, empresa, verCuentas, verTurnos, puedeAnular, puedeCobrar, esDueno }: CajaProps) {
  const caja = useCaja(companyId);
  // Revisa transferencias quien ve la caja (la base lo exige con app.sees_cash).
  const tr = useTransferencias(companyId, verTurnos);
  const [aviso, setAviso] = useState<string | null>(null);
  const router = useRouter();

  const abrir = async (conteo: Conteo) => {
    const ok = await caja.abrir(conteo);
    if (ok) {
      setAviso(`Caja abierta con fondo inicial de ${formatCurrency(totalConteo(conteo))}.`);
      router.push(RUTA_VENDER);
    }
    return ok;
  };
  const mover = async (mov: MovimientoCajaValido) => {
    const ok = await caja.moverEfectivo(mov);
    if (ok) setAviso(`Movimiento registrado por ${formatCurrency(mov.amount)}.`);
    return ok;
  };
  const cuadrar = async (turnoId: string) => {
    const ok = await caja.cuadrar(turnoId);
    if (ok) setAviso('Conciliación aprobada y registrada en el libro contable.');
    return ok;
  };
  const anular = async (ventaId: string, motivo: string) => {
    const ok = await caja.anular(ventaId, motivo);
    if (ok) setAviso('Venta anulada. Inventario y pagos revertidos.');
    return ok;
  };

  return (
    <>
      <PantallaCaja companyId={companyId} empresa={empresa} resumen={caja.data} isLoading={caja.isLoading} error={caja.error} onReintentar={caja.recargar}
        ocupado={caja.ocupado} errorAccion={caja.errorAccion} sinFondos={caja.sinFondos} onLimpiarError={caja.cerrarError}
        onAbrir={abrir} onMoverEfectivo={mover} onCerrarCaja={caja.cerrar} onCuadrar={cuadrar} onAnularVenta={anular}
        verCuentas={verCuentas} verTurnos={verTurnos} puedeAnular={puedeAnular} puedeCobrar={puedeCobrar} esDueno={esDueno}
        transferencias={verTurnos ? { cola: tr.cola, isLoading: tr.isLoading, error: tr.error, guardando: tr.guardando,
          onReintentar: tr.recargar, onRevisar: tr.revisar } : null} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </>
  );
}

export default function CajaPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const verCuentas = editaCuentas(esDueno, activa.roles);
  const verTurnos = verCuentas || activa.roles.some((r) => r === 'gerente' || r === 'contador' || r === 'permiso:caja.cuadrar' || r === 'permiso:reportes.ver');
  const puedeAnular = puedeAnularVenta(esDueno, activa.roles);
  const puedeCobrar = cobraAbonos(esDueno, activa.roles);
  return (
    <Caja key={activa.id} companyId={activa.id} empresa={{ nombre: activa.nombre, nit: activa.nit }}
      verCuentas={verCuentas} verTurnos={verTurnos} puedeAnular={puedeAnular} puedeCobrar={puedeCobrar} esDueno={esDueno} />
  );
}
