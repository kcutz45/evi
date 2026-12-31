/**
 * avisosPanel.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Ordena los avisos del Dashboard por prioridad: primero lo urgente, después lo que puede esperar.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026) quiere sus pendientes en una campana, ordenados por prioridad, y no en una fila de tarjetas.
 *
 * DEPENDE DE: lib/panelHoy.ts, lib/routes.ts
 * USADO EN:   hooks/useNotificaciones.ts
 * ---------------------------------------------------------------
 */
import type { TareaHoy } from '@/lib/panelHoy';
import { RUTA_PENDIENTES } from '@/lib/routes';

export interface GrupoAvisos { titulo: string; urgente: boolean; avisos: TareaHoy[] }

// De más a menos urgente: lo que detiene a alguien, dinero vencido, mercadería que falta.
const PRIORIDAD = ['autorizaciones', 'pagos', 'gastos-fijos', 'cobros', 'atrasados', 'notas-credito', 'bajo-minimo', 'llegan-hoy'];
// Quedarse corto de un producto avisa con tiempo: no es urgente como una deuda vencida.
const PUEDE_ESPERAR = ['bajo-minimo'];

const lugar = (t: TareaHoy) => { const i = PRIORIDAD.indexOf(t.clave); return i < 0 ? PRIORIDAD.length : i; };

/** El turno de caja no es un aviso: se muestra aparte, como estado (abierta o cerrada). */
export function agruparAvisos(tareas: TareaHoy[], autorizaciones: number | null): GrupoAvisos[] {
  const lista = tareas.filter((t) => t.clave !== 'turno');
  if (autorizaciones) {
    lista.push({ clave: 'autorizaciones', titulo: autorizaciones === 1 ? '1 autorización en espera' : `${autorizaciones} autorizaciones en espera`,
      detalle: 'Apruebe o rechace para continuar.', href: RUTA_PENDIENTES, tono: 'aviso' });
  }
  lista.sort((a, b) => lugar(a) - lugar(b));
  const esUrgente = (t: TareaHoy) => t.tono === 'aviso' && !PUEDE_ESPERAR.includes(t.clave);
  return [
    { titulo: 'Urgente', urgente: true, avisos: lista.filter(esUrgente) },
    { titulo: 'Por atender', urgente: false, avisos: lista.filter((t) => !esUrgente(t)) },
  ].filter((g) => g.avisos.length > 0);
}

// Todos los títulos empiezan con cuántos son: «3 pedidos atrasados».
const cuantos = (grupos: GrupoAvisos[]) => new Map(grupos.flatMap((g) => g.avisos.map((a) => [a.clave, Number.parseInt(a.titulo, 10) || 1] as const)));

/** ¿Llegó algo que no estaba? Que bajen o se resuelvan no cuenta como nuevo. */
export function hayMasAvisos(antes: GrupoAvisos[], ahora: GrupoAvisos[]): boolean {
  const previos = cuantos(antes);
  return [...cuantos(ahora)].some(([clave, n]) => n > (previos.get(clave) ?? 0));
}
