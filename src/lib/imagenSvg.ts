/**
 * imagenSvg.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convertir un dibujo SVG que ya está en pantalla (el ticket
 *            del pedido) en una imagen PNG lista para compartir o bajar.
 *
 * POR QUÉ EXISTE: El dueño quiere mandarle al proveedor un ticket además
 *            del mensaje (ronda 19). Se hace con lo que trae el navegador
 *            (XMLSerializer, Image y canvas), sin librerías nuevas.
 *
 * OJO al diseñarlo: el SVG se dibuja suelto, fuera de la página, así que
 *            las clases de Tailwind NO llegan. Colores y letra van como
 *            atributos (fill, font-family, font-size) tomados de tokens.ts.
 *            La letra Outfit puede no estar: poné «Outfit, Arial, sans-serif».
 *
 * DEPENDE DE: lib/constants.ts
 * USADO EN:   hooks/useCompartirTicket.ts
 * ---------------------------------------------------------------
 */
import { ESCALA_TICKET } from '@/lib/constants';

const XMLNS = 'http://www.w3.org/2000/svg';

// Tamaño del dibujo: el del viewBox si lo tiene; si no, el que ocupa en pantalla.
function medidas(svg: SVGSVGElement): { ancho: number; alto: number } {
  const caja = svg.viewBox.baseVal;
  if (caja && caja.width > 0 && caja.height > 0) return { ancho: caja.width, alto: caja.height };
  const r = svg.getBoundingClientRect();
  return { ancho: r.width, alto: r.height };
}

function cargarImagen(url: string): Promise<HTMLImageElement> {
  return new Promise((resolver, fallar) => {
    const img = new Image();
    img.onload = () => resolver(img);
    img.onerror = () => fallar(new Error('No fue posible dibujar el ticket.'));
    img.src = url;
  });
}

/** El SVG como PNG, al doble de tamaño y con fondo blanco (WhatsApp pinta negro lo transparente). */
export async function svgAPng(svg: SVGSVGElement): Promise<Blob> {
  const { ancho, alto } = medidas(svg);
  const copia = svg.cloneNode(true) as SVGSVGElement;
  copia.setAttribute('xmlns', XMLNS);
  copia.setAttribute('width', String(ancho));
  copia.setAttribute('height', String(alto));
  const texto = new XMLSerializer().serializeToString(copia);
  const url = URL.createObjectURL(new Blob([texto], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = await cargarImagen(url);
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.ceil(ancho * ESCALA_TICKET);
    lienzo.height = Math.ceil(alto * ESCALA_TICKET);
    const ctx = lienzo.getContext('2d');
    if (!ctx) throw new Error('Este navegador no puede armar la imagen del ticket.');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    return await new Promise<Blob>((resolver, fallar) =>
      lienzo.toBlob((b) => (b ? resolver(b) : fallar(new Error('No fue posible armar la imagen del ticket.'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Baja el archivo (PC, o un celular que no comparte archivos). */
export function bajarArchivo(archivo: Blob, nombre: string): void {
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}
