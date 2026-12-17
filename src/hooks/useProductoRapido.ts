/**
 * useProductoRapido.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La hoja «Producto nuevo» de la compra directa: guarda el
 *            producto, recarga el inventario y, cuando ya aparece, lo
 *            agrega a la compra en la presentación y con el costo anotados.
 *
 * POR QUÉ EXISTE: Pedido del cliente (17-dic-2026): crear el producto ahí
 *            mismo, sin salir de la compra, y que su costo quede guardado.
 *
 * DEPENDE DE: hooks/useEnvio.ts, lib/productoRapido.ts, services/erp/productoService.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { aNuevoProducto, FORMA_PRODUCTO_RAPIDO, faltasProductoRapido, presentacionComprada, type FormaProductoRapido } from '@/lib/productoRapido';
import { crearProducto } from '@/services/erp/productoService';
import type { Producto } from '@/types/catalogo';
import { useEnvio } from './useEnvio';

interface Espera { id: string; presentacion: string; costo: string }

export function useProductoRapido(companyId: string, productos: Producto[], recargar: () => void,
  agregar: (p: Producto, presentacionId?: string, costo?: string) => void) {
  const [abierta, setAbierta] = useState(false);
  const [forma, setForma] = useState<FormaProductoRapido>(FORMA_PRODUCTO_RAPIDO);
  const [intento, setIntento] = useState(false);
  const [espera, setEspera] = useState<Espera | null>(null);
  const envio = useEnvio();
  const faltas = faltasProductoRapido(forma);

  // El inventario recargado ya trae el producto: entra a la compra con su costo.
  useEffect(() => {
    const p = espera ? productos.find((x) => x.id === espera.id) : undefined;
    if (!p || !espera) return;
    const pres = p.presentaciones.find((x) => x.nombre === espera.presentacion);
    agregar(p, pres?.id, espera.costo);
    setEspera(null);
  }, [espera, productos, agregar]);

  const guardar = () => {
    setIntento(true);
    if (Object.keys(faltas).length > 0 || envio.enviando) return;
    let id = '';
    void envio.enviar(async (clave) => { id = await crearProducto(companyId, clave, aNuevoProducto(forma)); }).then((ok) => {
      if (!ok) return;
      setEspera({ id, presentacion: presentacionComprada(forma), costo: forma.costo });
      setAbierta(false);
      recargar();
    });
  };
  return {
    abierta, forma, intento, faltas, enviando: envio.enviando, error: envio.error,
    abrir: () => { setForma(FORMA_PRODUCTO_RAPIDO); setIntento(false); setAbierta(true); },
    cerrar: () => setAbierta(false),
    cambiar: (c: Partial<FormaProductoRapido>) => setForma((f) => ({ ...f, ...c })),
    guardar,
  };
}
