/**
 * jornadas.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Textos y reglas de la entrada y la salida: horas trabajadas,
 *            dónde marcó y qué falta para corregir.
 *
 * POR QUÉ EXISTE: Lo usan la pantalla del encargado y la del empleado; el
 *            mismo dato debe leerse igual en las dos.
 *
 * DEPENDE DE: lib/dates.ts, lib/constants.ts
 * USADO EN:   lib/sueldos.ts, components/erp/sueldos/*, components/erp/jornada/*
 * ---------------------------------------------------------------
 */
import type { FormaJornada, Jornada, Lugar } from '@/types/sueldos';
import { MOTIVO_MINIMO } from './constants';
import { horaGT } from './dates';
import type { FallaUbicacion } from './ubicacion';

const MINUTOS_HORA = 60;
const METROS_KM = 1000;
// Los que acepta la base (71). Con más, alguien podía irse y seguir contando como dentro.
export const RADIO_MINIMO = 5;
export const RADIO_MAXIMO = 20;

export function textoHoras(minutos: number): string {
  const h = Math.floor(minutos / MINUTOS_HORA);
  const m = minutos % MINUTOS_HORA;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const textoDistancia = (metros: number) => (metros < METROS_KM ? `${metros} m` : `${(metros / METROS_KM).toFixed(1)} km`);

// Dónde marcó, para el encargado.
export function textoLugar(lugar: Lugar, distancia: number | null): string {
  switch (lugar) {
    case 'dentro': return 'En el negocio';
    case 'fuera': return distancia === null ? 'Fuera del negocio' : `A ${textoDistancia(distancia)} del negocio`;
    case 'sin_ubicacion': return distancia === null ? 'Sin ubicación' : 'Ubicación imprecisa';
    case 'a_mano': return 'Ingresada a mano';
    default: return 'Ubicación sin comprobar';
  }
}

const EN_DUDA: (Lugar | null)[] = ['fuera', 'sin_ubicacion'];
export const enDuda = (j: Jornada) => !j.quitada && (EN_DUDA.includes(j.lugarEntrada) || EN_DUDA.includes(j.lugarSalida) || j.revisionesFuera > 0);

export const tramo = (entrada: string, salida: string | null) => `${horaGT(entrada)} – ${salida ? horaGT(salida) : 'sin salida'}`;

// Una línea para la lista: horas del día, o desde cuándo está trabajando.
export function resumenJornadas(jornadas: Jornada[]): string | null {
  const vigentes = jornadas.filter((j) => !j.quitada);
  if (vigentes.length === 0) return null;
  if (vigentes.some((j) => j.sinSalida)) return 'Sin salida';
  const abierta = vigentes.find((j) => !j.salida);
  if (abierta) return `Desde ${horaGT(abierta.entrada)}`;
  return textoHoras(vigentes.reduce((t, j) => t + (j.minutos ?? 0), 0));
}

const hora24 = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Guatemala', hour: '2-digit', minute: '2-digit' });
// Marca de la base → '08:05', como lo pide <input type="time">.
export const horaCampo = (marca: string | null) => (marca ? hora24.format(new Date(marca)) : '');

export function faltaEnJornada(f: FormaJornada, quitar: boolean): string | null {
  if (!quitar && (!f.entrada || !f.salida)) return 'Ingrese la hora de entrada y de salida.';
  return f.motivo.trim().length < MOTIVO_MINIMO ? `Ingrese el motivo (mínimo ${MOTIVO_MINIMO} letras).` : null;
}

// Lo que se le dice al empleado al marcar.
export function avisoDeMarca(tipo: 'entrada' | 'salida', lugar: Lugar, falla: FallaUbicacion | null): string {
  const listo = tipo === 'entrada' ? 'Entrada registrada' : 'Salida registrada';
  if (lugar === 'fuera') return `${listo} fuera del negocio.`;
  if (lugar !== 'sin_ubicacion') return `${listo}.`;
  if (falla === 'permiso') return `${listo} sin ubicación. Permítala en su navegador.`;
  return falla ? `${listo} sin ubicación.` : `${listo} con ubicación imprecisa.`;
}
