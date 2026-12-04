/**
 * page.tsx (/caja/cuentas)
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas de dinero de la empresa activa: Cajón, bancos y
 *            caja chica con su saldo; agregar cuenta de banco.
 *
 * POR QUÉ EXISTE: Une la empresa y hooks/useCuentasDinero.ts con la
 *            pantalla, que solo pinta. ?listo=movimiento avisa lo recién
 *            registrado. Solo el Dueño y el Gerente ven los
 *            saldos (permiso config.editar).
 *
 * USADO EN:   ruta /caja/cuentas (RUTA_CUENTAS_DINERO)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { ListaCuentas } from '@/components/erp/caja/ListaCuentas';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCuentasDinero } from '@/hooks/useCuentasDinero';
import { editaCuentas } from '@/lib/cuentasDinero';
import type { CuentaConSaldo, DatosCuenta } from '@/types/facturas';

function Cuentas({ companyId }: { companyId: string }) {
  const cuentas = useCuentasDinero(companyId);
  const listo = useSearchParams().get('listo');
  const [aviso, setAviso] = useState<string | null>(listo === 'movimiento' ? 'Movimiento registrado.' : null);
  const crear = async (d: DatosCuenta) => {
    const ok = await cuentas.crear(d);
    if (ok) setAviso('Cuenta agregada. Ya podés pagar desde ella.');
    return ok;
  };
  const archivar = (c: CuentaConSaldo) => {
    void cuentas.archivar(c).then((ok) => ok && setAviso(c.archivada ? 'Cuenta recuperada.' : 'Cuenta archivada: ya no sale para pagar.'));
  };
  return (
    <>
      <ListaCuentas cuentas={cuentas.data.cuentas} movimientos={cuentas.data.movimientos} isLoading={cuentas.isLoading} error={cuentas.error} puedeEditar
        enviando={cuentas.enviando} onCrear={crear}
        moviendo={cuentas.moviendo} errorMovimiento={cuentas.errorMovimiento} onMover={cuentas.mover} onArchivar={archivar} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
      <AvisoErp texto={cuentas.errorEnvio} onCerrar={cuentas.cerrarError} />
    </>
  );
}

function CuentasDinero() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!editaCuentas(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no ve las cuentas" mensaje="Las cuentas de dinero las maneja el Dueño o el Gerente." />;
  }
  return <Cuentas key={activa.id} companyId={activa.id} />;
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function CuentasDineroPage() {
  return <Suspense><CuentasDinero /></Suspense>;
}
