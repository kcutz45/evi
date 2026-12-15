/**
 * ZonaImpresion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que sale en papel: cada etiqueta repetida según su
 *            cantidad, una por página en térmica o en cuadrícula de
 *            3 columnas en hoja carta.
 *
 * POR QUÉ EXISTE: Se monta directo en <body> para que la hoja de
 *            impresión (globals.css, .zona-impresion) oculte todo lo
 *            demás de la app. En pantalla no se ve.
 *
 * DEPENDE DE: components/erp/etiquetas/Etiqueta.tsx
 * USADO EN:   components/erp/etiquetas/Etiquetas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FormatoEtiqueta, ItemEtiqueta } from '@/types/etiquetas';
import { Etiqueta } from './Etiqueta';

interface ZonaImpresionProps {
  cola: ItemEtiqueta[];
  formato: FormatoEtiqueta;
  conPrecio: boolean;
}

// Una entrada por etiqueta física (3 de Coca = 3 entradas).
function repetidas(cola: ItemEtiqueta[]) {
  return cola.flatMap((it) => Array.from({ length: it.cantidad }, (_, i) => ({ it, clave: `${it.barcodeId}-${i}` })));
}

export function ZonaImpresion({ cola, formato, conPrecio }: ZonaImpresionProps) {
  // El portal necesita document: solo existe ya montado en el navegador.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  if (!montado || cola.length === 0) return null;

  const todas = repetidas(cola);
  const contenido = formato === 'termica'
    ? todas.map(({ it, clave }) => (
      <div key={clave} className="pagina-termica"><Etiqueta item={it} formato="termica" conPrecio={conPrecio} /></div>
    ))
    : (
      <div className="pagina-hoja grid grid-cols-[repeat(3,64mm)]">
        {todas.map(({ it, clave }) => (
          <div key={clave} className="break-inside-avoid"><Etiqueta item={it} formato="hoja" conPrecio={conPrecio} /></div>
        ))}
      </div>
    );
  return createPortal(<div className="zona-impresion" aria-hidden>{contenido}</div>, document.body);
}
