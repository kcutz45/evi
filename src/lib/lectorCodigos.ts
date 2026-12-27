/**
 * lectorCodigos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Elige el lector de códigos de barras: el del navegador
 *            (BarcodeDetector) o ZXing, y los textos de lo que puede fallar.
 *
 * POR QUÉ EXISTE: Android lo trae incluido; iPhone y Windows no. Aquí se
 *            decide una sola vez y el resto no se entera.
 *
 * DEPENDE DE: lib/lectorZxing.ts
 * USADO EN:   hooks/useCamaraCodigos.ts
 * ---------------------------------------------------------------
 */
export interface LectorCodigos {
  detect: (origen: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}

interface ConstructorLector {
  new (opciones?: { formats: string[] }): LectorCodigos;
  getSupportedFormats: () => Promise<string[]>;
}

const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'];

export const SIN_CAMARA = 'Este navegador no permite usar la cámara. Escriba el código o abra EVI en Safari o Chrome.';

async function lectorPropio(): Promise<LectorCodigos | null> {
  const Lector = (window as Window & { BarcodeDetector?: ConstructorLector }).BarcodeDetector;
  if (!Lector) return null;
  const formats = (await Lector.getSupportedFormats()).filter((f) => FORMATOS.includes(f));
  // Sin código de productos (EAN-13) no sirve para una tienda.
  return formats.includes('ean_13') ? new Lector({ formats }) : null;
}

export async function crearLector(): Promise<LectorCodigos> {
  const propio = await lectorPropio().catch(() => null);
  return propio ?? (await import('./lectorZxing')).crearLectorZxing();
}

export function textoErrorCamara(error: unknown): string {
  const nombre = error instanceof DOMException ? error.name : '';
  if (nombre === 'NotAllowedError') return 'La cámara está bloqueada. Permita su uso en los ajustes del navegador y vuelva a intentar.';
  if (nombre === 'NotFoundError' || nombre === 'OverconstrainedError') return 'No se encontró una cámara en este dispositivo.';
  if (nombre === 'NotReadableError') return 'Otra aplicación está usando la cámara. Ciérrela y vuelva a intentar.';
  return 'No fue posible abrir la cámara.';
}
