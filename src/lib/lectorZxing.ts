/**
 * lectorZxing.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lee códigos de barras de la cámara con la librería ZXing.
 *
 * POR QUÉ EXISTE: Safari (iPhone) y las PC no traen lector propio. Va en
 *            archivo aparte: se descarga solo al abrir la cámara.
 *
 * DEPENDE DE: @zxing/browser, @zxing/library
 * USADO EN:   lib/lectorCodigos.ts
 * ---------------------------------------------------------------
 */
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import type { LectorCodigos } from './lectorCodigos';

const FORMATOS = [
  BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.QR_CODE,
];
// Solo se lee el centro, donde está el recuadro: es más rápido y no toma códigos vecinos.
const PARTE_ANCHO = 0.9;
const PARTE_ALTO = 0.6;

export function crearLectorZxing(): LectorCodigos {
  const lector = new BrowserMultiFormatReader(new Map<DecodeHintType, unknown>([
    [DecodeHintType.POSSIBLE_FORMATS, FORMATOS], [DecodeHintType.TRY_HARDER, true],
  ]));
  const lienzo = document.createElement('canvas');
  const lapiz = lienzo.getContext('2d', { willReadFrequently: true });
  return {
    detect: async (video) => {
      const ancho = Math.round(video.videoWidth * PARTE_ANCHO);
      const alto = Math.round(video.videoHeight * PARTE_ALTO);
      if (!lapiz || ancho === 0 || alto === 0) return [];
      lienzo.width = ancho;
      lienzo.height = alto;
      lapiz.drawImage(video, (video.videoWidth - ancho) / 2, (video.videoHeight - alto) / 2, ancho, alto, 0, 0, ancho, alto);
      // Si no hay código en el cuadro, ZXing lanza un error: el hook lo trata como «nada».
      return [{ rawValue: lector.decodeFromCanvas(lienzo).getText() }];
    },
  };
}
