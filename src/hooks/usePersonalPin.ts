/**
 * usePersonalPin.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Acciones del Dueño sobre el personal con PIN: crearlo,
 *            cambiarle el PIN y ajustarle los permisos.
 *
 * POR QUÉ EXISTE: useMiembros ya maneja la lista y los roles; esto
 *            suma lo del personal sin pasar el tope de líneas. Cada
 *            acción devuelve el mensaje de error, o null si salió bien.
 *
 * DEPENDE DE: services/erp/personalService.ts, lib/personal.ts
 * USADO EN:   app/(erp)/miembros/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { ModoPermiso } from '@/lib/permisosEquipo';
import { validarNuevoPersonal, type NuevoPersonal } from '@/lib/personal';
import { cambiarPermisoDe, cambiarPinPersonal, crearPersonal } from '@/services/erp/personalService';

type Datos = Omit<NuevoPersonal, 'companyId'>;

const mensaje = (err: unknown, texto: string) => (err instanceof Error ? err.message : texto);

export function usePersonalPin(companyId: string, recargar: () => void) {
  const [enviando, setEnviando] = useState(false);

  // Envuelve una acción: marca «enviando», recarga la lista y devuelve el error.
  const correr = async (accion: () => Promise<void>, texto: string): Promise<string | null> => {
    setEnviando(true);
    try {
      await accion();
      recargar();
      return null;
    } catch (err) {
      return mensaje(err, texto);
    } finally {
      setEnviando(false);
    }
  };

  const agregarPersonal = (datos: Datos) => {
    const v = validarNuevoPersonal(datos);
    if (!v.ok) return Promise.resolve(v.error);
    return correr(() => crearPersonal({ ...datos, companyId }), 'No se pudo crear.');
  };

  const cambiarPin = (userId: string, pin: string) =>
    correr(() => cambiarPinPersonal({ companyId, userId, pin }), 'No se pudo cambiar el PIN.');

  const cambiarPermiso = (userId: string, permiso: string, modo: ModoPermiso) =>
    correr(() => cambiarPermisoDe(companyId, userId, permiso, modo), 'No se pudo cambiar el permiso.');

  return { enviandoPersonal: enviando, agregarPersonal, cambiarPin, cambiarPermiso };
}
