/**
 * useCuentasDispositivo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las personas que ya entraron (con PIN o con correo) en este
 *            navegador: { cuentas, listo, recordar, olvidar }.
 *
 * POR QUÉ EXISTE: La lista vive en localStorage, que no existe en el
 *            servidor: se lee al montar. `listo` evita que la pantalla
 *            enseñe un instante el formulario completo antes de saber.
 *
 * DEPENDE DE: lib/cuentasDispositivo.ts
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { correoDe, leerCuentas, quitarCuenta, sumarCuenta, type CuentaDispositivo } from '@/lib/cuentasDispositivo';

const LLAVE = 'evi-cuentas-dispositivo';

// En modo privado el navegador puede negar el almacenamiento: se sigue sin recordar.
function guardar(lista: CuentaDispositivo[]) {
  try { localStorage.setItem(LLAVE, JSON.stringify(lista)); } catch { /* sin memoria */ }
}
function leer(): CuentaDispositivo[] {
  try { return leerCuentas(localStorage.getItem(LLAVE)); } catch { return []; }
}

export function useCuentasDispositivo() {
  const [cuentas, setCuentas] = useState<CuentaDispositivo[]>([]);
  const [listo, setListo] = useState(false);
  useEffect(() => { setCuentas(leer()); setListo(true); }, []);

  const poner = (lista: CuentaDispositivo[]) => { guardar(lista); setCuentas(lista); };
  return {
    cuentas,
    listo,
    // Se llama justo antes de cambiar de página: solo guarda, no repinta.
    recordar: (c: CuentaDispositivo) => guardar(sumarCuenta(leer(), c)),
    olvidar: (c: CuentaDispositivo) => poner(quitarCuenta(leer(), correoDe(c))),
  };
}
