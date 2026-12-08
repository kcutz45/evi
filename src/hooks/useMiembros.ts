/**
 * useMiembros.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El equipo de la empresa activa y las acciones de la
 *            pantalla de Miembros: agregar por correo y activar o
 *            desactivar un rol. Expone { data, isLoading, error, ... }.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí se valida, se llama al
 *            servicio y se recarga la lista.
 *
 * DEPENDE DE: services/erp/miembrosService.ts, lib/miembros.ts,
 *             hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/miembros/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { validarNuevoMiembro } from '@/lib/miembros';
import { agregarMiembro, cambiarRolActivo, listarEquipo } from '@/services/erp/miembrosService';
import type { EquipoEmpresa } from '@/types/miembros';
import { useAsyncData } from './useAsyncData';

const VACIO: EquipoEmpresa = { miembros: [], roles: [], permisos: [] };
const mensaje = (err: unknown, texto: string) => (err instanceof Error ? err.message : texto);

export function useMiembros(companyId: string) {
  const carga = useAsyncData<EquipoEmpresa>(() => listarEquipo(companyId), VACIO, companyId);
  const [enviando, setEnviando] = useState(false);

  // Devuelve el error para mostrarlo en el formulario, o null si salió bien.
  const agregar = async (correo: string, rol: string): Promise<string | null> => {
    const v = validarNuevoMiembro(correo, rol);
    if (!v.ok) return v.error;
    setEnviando(true);
    try {
      await agregarMiembro(companyId, v.correo, v.rol);
      carga.recargar();
      return null;
    } catch (err) {
      return mensaje(err, 'No se pudo agregar.');
    } finally {
      setEnviando(false);
    }
  };

  const cambiarActivo = async (userId: string, rol: string, activo: boolean): Promise<string | null> => {
    try {
      await cambiarRolActivo(companyId, userId, rol, activo);
      carga.recargar();
      return null;
    } catch (err) {
      return mensaje(err, 'No se pudo cambiar el rol.');
    }
  };

  return { ...carga, enviando, agregar, cambiarActivo };
}
