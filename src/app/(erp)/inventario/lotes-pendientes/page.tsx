/**
 * page.tsx (/inventario/lotes-pendientes)
 * ---------------------------------------------------------------
 * PROPÓSITO: Completar los lotes que entraron pendientes en la empresa
 *            activa.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso compra.recibir (Dueño,
 *            Gerente y Bodeguero), el inventario y complete_lot con la
 *            pantalla, que solo pinta. Fase 3.
 *
 * USADO EN:   ruta /inventario/lotes-pendientes (RUTA_LOTES_PENDIENTES)
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { LotesPendientes } from '@/components/erp/inventario/LotesPendientes';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { lotesPendientes } from '@/lib/lotes';
import { recibeCompras } from '@/lib/proveedores';
import { completarLote } from '@/services/erp/loteService';

export default function LotesPendientesPage() {
  const { activa, esDueno } = useEmpresaActual();
  const inventario = useInventario(activa?.id ?? null);
  const [aviso, setAviso] = useState<string | null>(null);
  if (!activa) return null;
  if (!recibeCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no permite registrar lotes" mensaje="Solicite al Dueño, al Gerente o al Bodeguero que lo haga." />;
  }
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar el inventario" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  const completar = async (id: string, codigo: string, vence: string) => {
    try {
      await completarLote(activa.id, id, codigo, vence);
      setAviso(`Lote ${codigo.trim().toUpperCase()} registrado`);
      inventario.recargar();
      return true;
    } catch (err) {
      setAviso(err instanceof Error ? err.message : 'No se pudo guardar el lote.');
      return false;
    }
  };
  return (
    <>
      <LotesPendientes lotes={lotesPendientes(inventario.data)} onCompletar={completar} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </>
  );
}
