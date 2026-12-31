/**
 * VentanasSueldos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué ventana de Sueldos está abierta y qué hace cada una.
 *
 * POR QUÉ EXISTE: Pagar, adelanto, datos, pagos y recibo se abren unas desde
 *            otras; aquí queda el recorrido y la pantalla solo lista.
 *
 * DEPENDE DE: hooks/useSueldos.ts y las hojas de esta carpeta
 * USADO EN:   ./PantallaSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { Sueldos } from '@/hooks/useSueldos';
import { fechaLarga } from '@/lib/dates';
import type { PagoSueldo, TableroSueldos } from '@/types/sueldos';
import { HojaAdelanto } from './HojaAdelanto';
import { HojaApoyo } from './HojaApoyo';
import { HojaDatosEmpleado } from './HojaDatosEmpleado';
import { HojaEmpleado } from './HojaEmpleado';
import { HojaJornadas } from './HojaJornadas';
import { HojaPagarSueldo } from './HojaPagarSueldo';
import { HojaReciboSueldo } from './HojaReciboSueldo';
import { HojaUbicacion } from './HojaUbicacion';

export type VentanaSueldos = { hoja: 'nuevo' } | { hoja: 'apoyo' } | { hoja: 'ubicacion' } | { hoja: 'horas' | 'pagar' | 'pagos' | 'adelanto' | 'editar'; id: string } | { hoja: 'recibo'; id: string; pago: PagoSueldo } | null;

interface VentanasSueldosProps {
  s: Sueldos;
  t: TableroSueldos;
  companyId: string;
  negocio: string;
  esDueno: boolean;
  abierta: VentanaSueldos;
  abrir: (v: VentanaSueldos) => void;
  onListo: (texto: string) => void;
}

export function VentanasSueldos({ s, t, companyId, negocio, esDueno, abierta, abrir, onListo }: VentanasSueldosProps) {
  if (!abierta) return null;
  const con = async (paso: Promise<boolean>, texto: string) => { const ok = await paso; if (ok) onListo(texto); return ok; };
  const cerrar = () => abrir(null);
  const comun = { enviando: s.enviando, error: s.errorEnvio, onCambio: s.limpiar, onCerrar: cerrar };
  const dinero = { cuentas: t.cuentas, cuentaInicial: s.cuentaId, sinFondos: s.sinFondos };
  if (abierta.hoja === 'apoyo') return <HojaApoyo {...comun} {...dinero} onPagar={(f) => con(s.pagarApoyo(f), 'Pago registrado en Gastos.')} />;
  if (abierta.hoja === 'ubicacion') return <HojaUbicacion {...comun} actual={t.lugar} onGuardar={(u, radio) => con(s.ubicar(u, radio), 'Ubicación guardada.')} />;
  if (abierta.hoja === 'nuevo') {
    return <HojaDatosEmpleado {...comun} usuarios={t.usuarios} onGuardar={(f) => con(s.guardarEmpleado(f), 'Empleado agregado.')} onQuitar={() => Promise.resolve(false)} />;
  }
  const { id } = abierta;
  const e = t.empleados.find((x) => x.id === id);
  if (!e) return null;
  switch (abierta.hoja) {
    case 'pagar': return <HojaPagarSueldo {...comun} {...dinero} e={e} hoy={s.hoy} onPagar={(f) => con(s.pagar(e, f), 'Pago registrado.')} />;
    case 'adelanto': return <HojaAdelanto {...comun} {...dinero} e={e} onGuardar={(f) => con(s.adelantar(id, f), 'Adelanto registrado.')} />;
    case 'horas': return <HojaJornadas {...comun} e={e} fecha={fechaLarga(s.fecha)} puedeCorregir={t.paga || !e.propio}
      onGuardar={(jornadaId, f, quitar) => con(s.corregir(id, jornadaId, f, quitar), quitar ? 'Horas quitadas.' : 'Horas guardadas.')} />;
    case 'editar': return <HojaDatosEmpleado {...comun} usuarios={t.usuarios} e={e} onGuardar={(f) => con(s.guardarEmpleado(f, id), 'Empleado guardado.')} onQuitar={() => con(s.quitarEmpleado(id), 'Empleado quitado.')} />;
    case 'recibo': return <HojaReciboSueldo {...comun} negocio={negocio} empleado={e.nombre} p={abierta.pago} hoy={s.hoy} puedeAnular={esDueno} onAnular={(m) => con(s.anular(abierta.pago.id, m), 'Pago anulado.')} />;
    default: return <HojaEmpleado companyId={companyId} e={e} hoy={s.hoy} onEditar={() => abrir({ hoja: 'editar', id })} onAdelanto={() => abrir({ hoja: 'adelanto', id })}
      onRecibo={(pago) => abrir({ hoja: 'recibo', id, pago })} onCerrar={cerrar} />;
  }
}
