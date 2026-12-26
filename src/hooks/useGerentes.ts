/**
 * useGerentes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las empresas con sus gerentes y lo que el dueño hace con
 *            ellos: crear, suspender o reactivar y cambiar el PIN.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta. Cada acción devuelve el
 *            mensaje de error, o null si salió bien, y recarga la lista.
 *
 * DEPENDE DE: services/erp/{gerentesService,miembrosService,personalService}.ts,
 *             lib/personal.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/gerentes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { EmpresaConGerentes } from '@/lib/gerentes';
import { validarNuevoPersonal, type NuevoPersonal } from '@/lib/personal';
import { listarGerentes } from '@/services/erp/gerentesService';
import { cambiarRolActivo } from '@/services/erp/miembrosService';
import { cambiarPinPersonal, crearPersonal } from '@/services/erp/personalService';
import { useAsyncData } from './useAsyncData';

const ROL_GERENTE = 'gerente';
const VACIO: EmpresaConGerentes[] = [];

export function useGerentes() {
  const carga = useAsyncData(listarGerentes, VACIO);
  const [enviando, setEnviando] = useState(false);

  const correr = async (accion: () => Promise<void>): Promise<string | null> => {
    setEnviando(true);
    try {
      await accion();
      carga.recargar();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'No se pudo guardar. Intente de nuevo.';
    } finally {
      setEnviando(false);
    }
  };

  const crear = (companyId: string, datos: Pick<NuevoPersonal, 'nombre' | 'telefono' | 'pin'>) => {
    const nuevo = { ...datos, rol: ROL_GERENTE };
    const v = validarNuevoPersonal(nuevo);
    return v.ok ? correr(() => crearPersonal({ ...nuevo, companyId })) : Promise.resolve(v.error);
  };
  const cambiarAcceso = (companyId: string, userId: string, activo: boolean) =>
    correr(() => cambiarRolActivo(companyId, userId, ROL_GERENTE, activo));
  const cambiarPin = (companyId: string, userId: string, pin: string) =>
    correr(() => cambiarPinPersonal({ companyId, userId, pin }));

  return { ...carga, enviando, crear, cambiarAcceso, cambiarPin };
}
