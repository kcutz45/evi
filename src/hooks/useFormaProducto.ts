/**
 * useFormaProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que el usuario va escribiendo en "Nuevo producto": los
 *            datos generales y la lista de presentaciones (agregar,
 *            cambiar, quitar).
 *
 * POR QUÉ EXISTE: El asistente (useNuevoProducto) decide pasos y envío;
 *            este hook solo guarda el borrador. Elegir el tipo ajusta la
 *            unidad y el nombre de la primera presentación (Libra,
 *            Tableta…) para que el usuario no empiece de cero.
 *
 * DEPENDE DE: lib/catalogo.ts, lib/productoSchema.ts, lib/constants.ts
 * USADO EN:   hooks/useNuevoProducto.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { presentacionInicial } from '@/lib/catalogo';
import { MAX_PRESENTACIONES } from '@/lib/constants';
import type { FilaPresentacion, FormaProducto } from '@/lib/productoSchema';
import type { TipoProducto } from '@/types/catalogo';

const FORMA_INICIAL: FormaProducto = {
  tipo: '', nombre: '', marca: '', categoria: '', unidad: 'unidad', sku: '', minimo: '', vence: false,
  principioActivo: '', concentracion: '', forma: '', laboratorio: '', registro: '', receta: false,
};

type CampoTexto = { [K in keyof FormaProducto]: FormaProducto[K] extends string ? K : never }[keyof FormaProducto];
export type CampoFila = Exclude<keyof FilaPresentacion, 'clave'>;

export function useFormaProducto() {
  const siguiente = useRef(1);
  const nuevaFila = (nombre = '', factor = ''): FilaPresentacion => ({
    clave: `f${siguiente.current++}`, nombre, factor, codigo: '', precio: '',
  });

  const [forma, setForma] = useState<FormaProducto>(FORMA_INICIAL);
  const [filas, setFilas] = useState<FilaPresentacion[]>(() => [nuevaFila('Unidad', '1')]);

  const cambiar = (campo: CampoTexto, valor: string) => setForma((f) => ({ ...f, [campo]: valor }));
  const marcar = (campo: 'vence' | 'receta', valor: boolean) => setForma((f) => ({ ...f, [campo]: valor }));

  const elegirTipo = (tipo: TipoProducto) => {
    const inicial = presentacionInicial(tipo);
    setForma((f) => ({ ...f, tipo, unidad: inicial.unidad }));
    // Solo se renombra la primera fila si el usuario no la tocó todavía.
    setFilas((actuales) => actuales.map((fila, i) => (
      i === 0 && fila.factor === '1' && !fila.codigo && !fila.precio ? { ...fila, nombre: inicial.nombre } : fila
    )));
  };

  // Si la primera presentación sigue como vino, toma el nombre de la
  // unidad: base "Frasco" → presentación "Frasco", no "Unidad".
  const elegirUnidad = (code: string, nombre: string) => {
    setForma((f) => ({ ...f, unidad: code }));
    setFilas((actuales) => actuales.map((fila, i) => (
      i === 0 && fila.factor === '1' && !fila.codigo && !fila.precio ? { ...fila, nombre } : fila
    )));
  };

  const cambiarFila = (clave: string, campo: CampoFila, valor: string) =>
    setFilas((actuales) => actuales.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)));

  const agregarFila = () => setFilas((actuales) => (
    actuales.length >= MAX_PRESENTACIONES ? actuales : [...actuales, nuevaFila()]
  ));

  const quitarFila = (clave: string) =>
    setFilas((actuales) => (actuales.length === 1 ? actuales : actuales.filter((f) => f.clave !== clave)));

  return { forma, filas, cambiar, marcar, elegirTipo, elegirUnidad, cambiarFila, agregarFila, quitarFila };
}
