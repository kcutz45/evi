/**
 * page.tsx (/clientes/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: La cuenta de un cliente de la empresa activa: lo que debe,
 *            sus abonos, abonar, completar datos y (el Dueño) su fiado.
 *
 * POR QUÉ EXISTE: Une la empresa, hooks/useCuentaCliente.ts y
 *            PantallaCuentaCliente, que solo pinta. Fase 5 (fiado).
 *
 * USADO EN:   ruta /clientes/<id> (rutaCliente)
 * ---------------------------------------------------------------
 */
'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PantallaCuentaCliente } from '@/components/erp/clientes/PantallaCuentaCliente';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCuentaCliente } from '@/hooks/useCuentaCliente';
import { useFotoCliente } from '@/hooks/useFotosClientes';
import { useTipoPrecio } from '@/hooks/useTipoPrecio';
import { EDITAN_PRECIOS } from '@/lib/constants';
import type { FormaCliente } from '@/types/clientes';

function Cuenta({ companyId, clienteId, esDueno, puedePrecios, abrirAbono }: {
  companyId: string; clienteId: string; esDueno: boolean; puedePrecios: boolean; abrirAbono: boolean;
}) {
  const c = useCuentaCliente(companyId, clienteId);
  const tipoPrecio = useTipoPrecio(companyId, clienteId, puedePrecios);
  const foto = useFotoCliente(companyId, clienteId);
  const guardarDatos = async (f: FormaCliente) => {
    const error = await c.guardarDatos(f);
    if (!error) tipoPrecio.recargar();
    return error;
  };
  // Solo la primera carga muestra «Cargando…»; al abonar se recarga sin parpadeo.
  if (c.isLoading && !c.data) return <EstadoErp tipo="cargando" />;
  if (c.error && !c.data) return <EstadoErp tipo="error" titulo="No fue posible cargar la cuenta" mensaje={c.error} onReintentar={c.recargar} />;
  if (!c.data) return <EstadoErp tipo="error" titulo="No encontramos ese cliente" mensaje="Vuelva a Clientes y búsquelo de nuevo." />;
  return (
    <PantallaCuentaCliente companyId={companyId} estado={c.data} debe={c.debe} cuentas={c.cuentasDinero} errorCuentas={c.errorCuentas}
      enviando={c.enviando} esDueno={esDueno} tipoPrecio={tipoPrecio} foto={foto} abrirAbono={abrirAbono}
      onAbonar={c.abonar} onGuardarDatos={guardarDatos} onCambiarCredito={c.cambiarCredito} />
  );
}

function CuentaConParametros(props: { companyId: string; clienteId: string; esDueno: boolean; puedePrecios: boolean }) {
  const params = useSearchParams();
  return <Cuenta {...props} abrirAbono={params.get('abonar') === '1'} />;
}

export default function CuentaClientePage() {
  const { id } = useParams<{ id: string }>();
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  // Límite y bloqueo: Dueño de la empresa (la base también lo exige).
  const dueno = esDueno || activa.roles.includes('dueno');
  return (
    <Suspense fallback={<EstadoErp tipo="cargando" />}>
      <CuentaConParametros key={`${activa.id}|${id}`} companyId={activa.id} clienteId={id} esDueno={dueno}
        puedePrecios={dueno || activa.roles.some((r) => EDITAN_PRECIOS.includes(r))} />
    </Suspense>
  );
}
