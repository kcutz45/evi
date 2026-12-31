/**
 * page.tsx (/configuracion)
 * ---------------------------------------------------------------
 * PROPÓSITO: La configuración del negocio elegido.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): un engranaje, en teléfono y
 *            computadora, para configurar cada negocio.
 *
 * DEPENDE DE: components/erp/configuracion/PantallaConfiguracion.tsx
 * USADO EN:   ruta /configuracion (RUTA_CONFIGURACION)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaConfiguracion } from '@/components/erp/configuracion/PantallaConfiguracion';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_CONFIGURACION } from '@/lib/routes';

export default function ConfiguracionPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!puedeEntrar(RUTA_CONFIGURACION, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no configura el negocio" mensaje="Lo hace el Dueño." />;
  }
  return <PantallaConfiguracion key={activa.id} empresa={activa} esDueno={esDueno} />;
}
