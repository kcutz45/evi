/**
 * useNotificaciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los avisos de la campana en todas las pantallas: los revisa
 *            cada minuto, y suena cuando llega uno nuevo.
 *
 * POR QUÉ EXISTE: Antes la campana vivía solo en el Dashboard. El dueño la
 *            quiere siempre arriba y con sonido (28-dic-2026). Solo funciona
 *            con EVI abierto; avisar con la app cerrada es otra etapa.
 *
 * DEPENDE DE: services/erp/panelService.ts, services/erp/empresaService.ts, lib/avisosPanel.ts
 * USADO EN:   components/erp/MarcoErp.tsx, components/erp/notificaciones/*
 * ---------------------------------------------------------------
 */
'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { agruparAvisos, hayMasAvisos, type GrupoAvisos } from '@/lib/avisosPanel';
import { tiposPermitidos, type TipoCalendario } from '@/lib/calendarioDia';
import { sumarDias } from '@/lib/calendarioPedidos';
import { horaGT, hoyGT } from '@/lib/dates';
import { AVISAR_FIJO_DIAS, tareaDeFijos } from '@/lib/gastos';
import { tareaDeNotas } from '@/lib/notasCredito';
import { tareasDeHoy, type TareasDeHoy } from '@/lib/panelHoy';
import { RUTA_INICIO } from '@/lib/routes';
import { prepararSonido, sonarAviso } from '@/lib/sonidoAviso';
import { contarPendientes } from '@/services/erp/empresaService';
import { listarFijosPorPagar } from '@/services/erp/gastoService';
import { listarNotasPendientes } from '@/services/erp/notaCreditoService';
import { cargarPanelHoy } from '@/services/erp/panelService';
import type { NotaPendiente } from '@/types/faltantes';
import type { FijoPorPagar } from '@/types/gastos';

const CADA_MS = 60_000;
// Las autorizaciones se miran cada vuelta; el resumen completo, que pesa más, cada cinco.
const RESUMEN_CADA = 5;

interface Avisos { companyId: string; grupos: GrupoAvisos[]; tipos: TipoCalendario[] }

interface NotificacionesState {
  avisos: Avisos | null;
  // Cambia cuando llega algo nuevo: la campana se mueve.
  llegadas: number;
  abierta: boolean;
  sonido: boolean;
  recibir: (a: Avisos) => void;
  abrir: () => void;
  cerrar: () => void;
  alternarSonido: () => void;
}

export const useNotificaciones = create<NotificacionesState>()(persist((set, get) => ({
  avisos: null,
  llegadas: 0,
  abierta: false,
  sonido: true,
  recibir: (a) => {
    const antes = get().avisos;
    const nuevo = antes?.companyId === a.companyId && hayMasAvisos(antes.grupos, a.grupos);
    if (nuevo && get().sonido) sonarAviso();
    set((s) => ({ avisos: a, llegadas: s.llegadas + (nuevo ? 1 : 0) }));
  },
  abrir: () => set({ abierta: true }),
  cerrar: () => set({ abierta: false }),
  alternarSonido: () => set((s) => ({ sonido: !s.sonido })),
}), { name: 'evi-notificaciones', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ sonido: s.sonido }) }));

// Un recordatorio no debe detener los demás avisos si falla: se conserva lo último.
const leerNotas = (companyId: string, antes: NotaPendiente[]) => listarNotasPendientes(companyId).catch(() => antes);
const leerFijos = (companyId: string, antes: FijoPorPagar[]) => listarFijosPorPagar(companyId, sumarDias(hoyGT(), AVISAR_FIJO_DIAS)).catch(() => antes);

// Una sola vez, en el marco del ERP. Al entrar o salir del Dashboard se revisa de nuevo.
export function useVigilarNotificaciones(companyId: string | null, decide: boolean) {
  const recibir = useNotificaciones((s) => s.recibir);
  const enInicio = usePathname() === RUTA_INICIO;
  useEffect(() => {
    window.addEventListener('pointerdown', prepararSonido, { once: true });
    return () => window.removeEventListener('pointerdown', prepararSonido);
  }, []);
  useEffect(() => {
    if (!companyId) return;
    let vivo = true;
    let vuelta = 0;
    let tareas: TareasDeHoy | null = null;
    let notas: NotaPendiente[] = [];
    let fijos: FijoPorPagar[] = [];
    const revisar = async () => {
      if (document.hidden) return;
      const conResumen = vuelta % RESUMEN_CADA === 0 || !tareas;
      vuelta += 1;
      try {
        const [panel, porDecidir, conNotas, conFijos] = await Promise.all([
          conResumen ? cargarPanelHoy(companyId) : null, decide ? contarPendientes(companyId) : null, conResumen && decide ? leerNotas(companyId, notas) : notas,
          conResumen ? leerFijos(companyId, fijos) : fijos]);
        notas = conNotas;
        fijos = conFijos;
        tareas = panel?.tareas ?? tareas;
        if (vivo && tareas) recibir({ companyId, grupos: agruparAvisos([...tareasDeHoy(tareas, horaGT), ...tareaDeNotas(notas, hoyGT()), ...tareaDeFijos(fijos, hoyGT())], porDecidir), tipos: tiposPermitidos(tareas, decide) });
      } catch {
        // Sin conexión: se conservan los avisos que ya estaban y se intenta en la próxima vuelta.
      }
    };
    void revisar();
    const reloj = setInterval(() => void revisar(), CADA_MS);
    return () => { vivo = false; clearInterval(reloj); };
  }, [companyId, decide, recibir, enInicio]);
}
