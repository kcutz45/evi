/**
 * sonidoAviso.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El sonido corto de una notificación nueva, y su vibración en
 *            los teléfonos que la permiten.
 *
 * POR QUÉ EXISTE: El dueño quiere enterarse sin mirar la pantalla
 *            (28-dic-2026). Se genera en el momento: no hay archivo de audio.
 *            El navegador solo deja sonar después del primer toque.
 *
 * USADO EN:   hooks/useNotificaciones.ts
 * ---------------------------------------------------------------
 */
const NOTAS = [{ hz: 880, en: 0 }, { hz: 1175, en: 0.14 }];
const DURA = 0.32;
const VOLUMEN = 0.12;
const VIBRA = [60, 40, 60];

let audio: AudioContext | null = null;

/** Se llama en el primer toque: iPhone exige que el audio nazca ahí. */
export function prepararSonido(): void {
  if (typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
}

function nota(ctx: AudioContext, hz: number, en: number): void {
  const inicio = ctx.currentTime + en;
  const tono = ctx.createOscillator();
  const volumen = ctx.createGain();
  tono.frequency.value = hz;
  volumen.gain.setValueAtTime(VOLUMEN, inicio);
  volumen.gain.exponentialRampToValueAtTime(0.001, inicio + DURA);
  tono.connect(volumen).connect(ctx.destination);
  tono.start(inicio);
  tono.stop(inicio + DURA);
}

export function sonarAviso(): void {
  if (audio?.state !== 'running') return;
  for (const n of NOTAS) nota(audio, n.hz, n.en);
  if ('vibrate' in navigator) navigator.vibrate(VIBRA);
}
