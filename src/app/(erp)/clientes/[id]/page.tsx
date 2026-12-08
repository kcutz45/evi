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

import { useParams } from 'next/navigation';
import { PantallaCuentaCliente } from '@/components/erp/clientes/PantallaCuentaCliente';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCuentaCliente } from '@/hooks/useCuentaCliente';

function Cuenta({ companyId, clienteId, esDueno }: { companyId: string; clienteId: string; esDueno: boolean }) {
  const c = useCuentaCliente(companyId, clienteId);
  // Solo la primera carga muestra «Cargando…»; al abonar se recarga sin parpadeo.
  if (c.isLoading && !c.data) return <EstadoErp tipo="cargando" />;
  if (c.error && !c.data) return <EstadoErp tipo="error" titulo="No pudimos cargar la cuenta" mensaje={c.error} />;
  if (!c.data) return <EstadoErp tipo="error" titulo="No encontramos ese cliente" mensaje="Volvé a Clientes y buscalo de nuevo." />;
  return (
    <PantallaCuentaCliente estado={c.data} debe={c.debe} cuentas={c.cuentasDinero} errorCuentas={c.errorCuentas}
      enviando={c.enviando} esDueno={esDueno}
      onAbonar={c.abonar} onGuardarDatos={c.guardarDatos} onCambiarCredito={c.cambiarCredito} />
  );
}

export default function CuentaClientePage() {
  const { id } = useParams<{ id: string }>();
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  // Límite y bloqueo: Dueño de la empresa (la base también lo exige).
  const dueno = esDueno || activa.roles.includes('dueno');
  return <Cuenta key={`${activa.id}|${id}`} companyId={activa.id} clienteId={id} esDueno={dueno} />;
}
