/**
 * useMovimientoInventario.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El asistente de ajuste, merma o traslado, paso a paso:
 *            qué pasó, por qué, dónde, productos y revisar. Guarda como
 *            un documento (AJ-, ME-, TR-).
 *
 * POR QUÉ EXISTE: Corrige el inventario sin editar números a mano: cada
 *            cambio queda en el Kardex con quién, cuándo y por qué. Cada
 *            paso dice qué le falta antes de dejar seguir.
 *
 * DEPENDE DE: services/erp/inventarioService.ts, lib/guiaMovimiento.ts,
 *             lib/movimientoInventario.ts, lib/revisionMovimiento.ts,
 *             hooks/useEnvio.ts, hooks/useAvisoAlSalir.ts
 * USADO EN:   app/(erp)/inventario/movimiento/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { faltaDelPaso, motivoTraslado, pasosDe } from '@/lib/guiaMovimiento';
import { aPayloadMovimiento, lineaMovimiento, motivoCompleto, sugerirVencido } from '@/lib/movimientoInventario';
import { revisarMovimiento } from '@/lib/revisionMovimiento';
import { confirmarDocumento } from '@/services/erp/inventarioService';
import type { Producto } from '@/types/catalogo';
import type { DatosInventario, LineaMovimiento, ModoAjuste, TipoMovimiento } from '@/types/inventario';
import { useAvisoAlSalir } from './useAvisoAlSalir';
import { useEnvio } from './useEnvio';

const SIN_MOTIVO = { opcion: '', detalle: '' };

function useLineas() {
  const [lineas, setLineas] = useState<LineaMovimiento[]>([]);
  const cada = (f: (l: LineaMovimiento) => LineaMovimiento) => setLineas((ls) => ls.map(f));
  return {
    lineas, vaciar: () => setLineas([]),
    sumar: (l: LineaMovimiento) => setLineas((ls) => [...ls, l]),
    cambiar: (c: string, cambio: Partial<LineaMovimiento>) => cada((l) => (l.clave === c ? { ...l, ...cambio } : l)),
    quitar: (c: string) => setLineas((ls) => ls.filter((l) => l.clave !== c)),
    // Al cambiar de tipo o de lugar, los lotes elegidos ya no aplican.
    limpiarLotes: () => cada((l) => ({ ...l, loteId: '' })),
    // Al cambiar de "conté" a "sobran/faltan", el número significa otra cosa.
    limpiarCantidades: () => cada((l) => ({ ...l, cantidad: '' })),
  };
}

// Paso actual, hasta dónde se llegó (el riel deja volver ahí) y en qué
// paso se tocó "Seguir" con algo pendiente (para marcarlo).
function usePasos(inicio: number) {
  const [paso, setPaso] = useState(inicio);
  const [hecho, setHecho] = useState(inicio);
  const [intento, setIntento] = useState(-1);
  const irA = (n: number) => { setPaso(n); setHecho((h) => Math.max(h, n)); };
  const reiniciar = (n: number) => { setPaso(n); setHecho(n); setIntento(-1); };
  return { paso, hecho, intento, setIntento, irA, reiniciar };
}

function useCampos(datos: DatosInventario, tipoInicial: TipoMovimiento) {
  const [tipo, setTipo] = useState<TipoMovimiento>(tipoInicial);
  const [modo, setModo] = useState<ModoAjuste>('conteo');
  const [origenElegido, setOrigen] = useState('');
  const [destinoElegido, setDestino] = useState('');
  const [motivo, setMotivo] = useState(SIN_MOTIVO);
  const origen = origenElegido || datos.ubicaciones[0]?.id || '';
  // Si el origen pasa a ser el destino elegido, el destino salta a otra.
  const destino = (destinoElegido !== origen && destinoElegido) || datos.ubicaciones.find((u) => u.id !== origen)?.id || '';
  const vendible = datos.ubicaciones.find((u) => u.id === destino)?.vendible ?? false;
  const razon = tipo === 'traslado' ? motivoCompleto(motivoTraslado(vendible), motivo.detalle) : motivoCompleto(motivo.opcion, motivo.detalle);
  return { tipo, setTipo, modo, setModo, origen, setOrigen, destino, setDestino, motivo, setMotivo, razon };
}

export type FormaMovimiento = ReturnType<typeof useMovimientoInventario>;

// Si vino ?producto= desde el Kardex, agrega ese producto una vez al cargar.
function useProductoInicial(productoId: string | null, productos: Producto[], sumar: (l: LineaMovimiento) => void) {
  const cargado = useRef(false);
  useEffect(() => {
    if (!productoId || cargado.current) return;
    const p = productos.find((x) => x.id === productoId);
    if (!p) return;
    cargado.current = true;
    sumar(lineaMovimiento(p));
  }, [productoId, productos, sumar]);
}

// yaElegido: se entró con ?tipo= (botón "Merma"): se arranca en el paso 2.
export function useMovimientoInventario(
  companyId: string | null, datos: DatosInventario, tipoInicial: TipoMovimiento, yaElegido = false, productoId: string | null = null,
) {
  const f = useCampos(datos, tipoInicial);
  const l = useLineas();
  useProductoInicial(productoId, datos.productos, l.sumar);
  const nav = usePasos(yaElegido ? 1 : 0);
  const envio = useEnvio();
  useAvisoAlSalir(l.lineas.length > 0);
  const pasos = pasosDe(f.tipo);
  const actual = pasos[nav.paso] ?? 'tipo';
  const revision = revisarMovimiento(l.lineas, { datos, tipo: f.tipo, modo: f.modo, origen: f.origen, destino: f.destino });
  const falta = faltaDelPaso(actual, { ...f, lineas: l.lineas.length, lineasListas: revision.listas });

  const elegirTipo = (t: TipoMovimiento) => {
    // Otro tipo: el motivo, los lotes y las cantidades significan otra cosa.
    if (t !== f.tipo) { f.setTipo(t); f.setMotivo(SIN_MOTIVO); l.limpiarLotes(); l.limpiarCantidades(); }
    nav.reiniciar(1);
  };
  const vencido = f.tipo === 'merma' && f.motivo.opcion === 'Vencido';
  const agregar = (p: Producto, presentacionId?: string) => {
    const nueva = lineaMovimiento(p, presentacionId);
    l.sumar(vencido && p.vence ? sugerirVencido(nueva, p, f.origen, datos.lotes) : nueva);
  };
  const guardar = (razon: string, id: string) => envio.enviar((clave) =>
    confirmarDocumento(id, clave, aPayloadMovimiento(f.tipo, f.origen, f.destino, razon, revision.efectivas, datos.productos)));
  // true = quedó guardado (último paso).
  const seguir = async (): Promise<boolean> => {
    if (falta) { nav.setIntento(nav.paso); return false; }
    if (actual !== 'revisar') { nav.irA(nav.paso + 1); return false; }
    const ok = !!f.razon && !!companyId && (await guardar(f.razon, companyId));
    if (ok) l.vaciar();
    return ok;
  };

  return {
    ...f, ...envio, lineas: l.lineas, pasos, paso: nav.paso, actual, hecho: nav.hecho, irA: nav.irA, falta,
    marcar: nav.intento === nav.paso, faltas: revision.faltas, efectivas: revision.efectivas, valor: revision.valor,
    elegirTipo, agregar, seguir, cambiar: l.cambiar, quitar: l.quitar,
    atras: () => nav.irA(Math.max(nav.paso - 1, 0)),
    elegirOrigen: (id: string) => { f.setOrigen(id); l.limpiarLotes(); },
    elegirModo: (m: ModoAjuste) => { f.setModo(m); l.limpiarCantidades(); },
  };
}
