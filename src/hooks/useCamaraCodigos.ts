/**
 * useCamaraCodigos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pide permiso, abre la cámara de atrás y avisa el primer
 *            código que lee. Apaga la cámara al leer o al cerrar.
 *
 * POR QUÉ EXISTE: En el teléfono no hay pistola lectora (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/lectorCodigos.ts
 * USADO EN:   components/erp/vender/HojaCamara.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { crearLector, SIN_CAMARA, textoErrorCamara, type LectorCodigos } from '@/lib/lectorCodigos';

const ENTRE_LECTURAS_MS = 180;
const VIBRA_MS = 60;
// La de atrás y con detalle suficiente para las barras finas.
const CAMARA: MediaTrackConstraints = { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } };

const apagar = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

// Un cuadro que no se pudo leer no es un error: se prueba con el siguiente.
async function leerCuadro(lector: LectorCodigos, video: HTMLVideoElement): Promise<string | null> {
  try {
    return (await lector.detect(video))[0]?.rawValue.trim() || null;
  } catch {
    return null;
  }
}

// Lee hasta tener dos lecturas iguales seguidas: una sola puede salir equivocada.
async function esperarCodigo(lector: LectorCodigos, video: HTMLVideoElement, sigue: () => boolean): Promise<string | null> {
  let anterior: string | null = null;
  while (sigue()) {
    const codigo = await leerCuadro(lector, video);
    if (codigo && codigo === anterior) return sigue() ? codigo : null;
    anterior = codigo;
    await new Promise((listo) => { window.setTimeout(listo, ENTRE_LECTURAS_MS); });
  }
  return null;
}

export function useCamaraCodigos(onCodigo: (codigo: string) => void) {
  const video = useRef<HTMLVideoElement>(null);
  const avisar = useRef(onCodigo);
  avisar.current = onCodigo;
  const [error, setError] = useState<string | null>(null);
  const [lista, setLista] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vivo = true;
    let flujo: MediaStream | null = null;
    const abrir = async () => {
      setError(null);
      setLista(false);
      try {
        if (!navigator.mediaDevices) { setError(SIN_CAMARA); return; }
        flujo = await navigator.mediaDevices.getUserMedia({ video: CAMARA });
        const lector = await crearLector();
        if (!vivo || !video.current) { apagar(flujo); return; }
        video.current.srcObject = flujo;
        await video.current.play();
        setLista(true);
        const codigo = await esperarCodigo(lector, video.current, () => vivo);
        if (!codigo) return;
        navigator.vibrate?.(VIBRA_MS);
        avisar.current(codigo);
      } catch (e) {
        apagar(flujo);
        if (vivo) setError(textoErrorCamara(e));
      }
    };
    void abrir();
    return () => { vivo = false; apagar(flujo); };
  }, [intento]);

  return { video, error, lista, reintentar: useCallback(() => setIntento((n) => n + 1), []) };
}
