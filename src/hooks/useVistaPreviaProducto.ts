/**
 * useVistaPreviaProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cómo quedarán guardados el nombre, la marca y el código interno
 *            del producto que se está escribiendo.
 *
 * POR QUÉ EXISTE: Como en Alegra, se ve el resultado antes de guardar. El
 *            texto lo da la misma función de la base que lo aplicará, para
 *            que la vista previa nunca diga otra cosa.
 *
 * DEPENDE DE: services/erp/formatoDatosService.ts, lib/formatoDatos.ts
 * USADO EN:   app/(erp)/productos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { ESPERA_BUSQUEDA_VENTA_MS } from '@/lib/constants';
import type { FormatoDatos, VistaPreviaProducto } from '@/lib/formatoDatos';
import { previaDeNombres } from '@/services/erp/formatoDatosService';

interface Escrito { nombre: string; marca: string; sku: string }

export function useVistaPreviaProducto(companyId: string, formato: FormatoDatos | null, escrito: Escrito): VistaPreviaProducto {
  const nombre = escrito.nombre.trim();
  const marca = escrito.marca.trim();
  const [previa, setPrevia] = useState({ de: '', nombre: '', marca: '' });
  const clave = `${nombre}\n${marca}`;
  const conRegla = Boolean(formato?.nombres) && formato?.nombres !== 'libre';

  useEffect(() => {
    if (!conRegla || clave === '\n') return undefined;
    let vigente = true;
    const reloj = window.setTimeout(() => {
      previaDeNombres(companyId, [nombre, marca])
        .then(([n = nombre, m = marca]) => { if (vigente) setPrevia({ de: clave, nombre: n, marca: m }); })
        // Sin conexión se muestra lo escrito; la base aplica la regla al guardar.
        .catch(() => { if (vigente) setPrevia({ de: '', nombre: '', marca: '' }); });
    }, ESPERA_BUSQUEDA_VENTA_MS);
    return () => { vigente = false; window.clearTimeout(reloj); };
  }, [companyId, conRegla, clave, nombre, marca]);

  const lista = conRegla && previa.de === clave;
  const siguiente = formato?.siguiente ?? null;
  return {
    nombre: lista ? previa.nombre : nombre, marca: lista ? previa.marca : marca,
    codigo: escrito.sku.trim().toUpperCase() || siguiente, siguiente,
  };
}
