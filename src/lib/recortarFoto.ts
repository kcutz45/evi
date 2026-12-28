/**
 * recortarFoto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convertir la foto elegida en un cuadro JPG pequeño.
 *
 * POR QUÉ EXISTE: Una foto de teléfono pesa varios MB y trae la ubicación
 *            donde se tomó; al redibujarla queda liviana y sin esos datos.
 *
 * DEPENDE DE: nada (navegador)
 * USADO EN:   hooks/useFotosClientes.ts
 * ---------------------------------------------------------------
 */
const LADO = 512;
const CALIDAD = 0.85;
const NO_SE_PUDO = 'No fue posible leer esa imagen. Elija otra.';

export async function recortarFoto(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo).catch((err: unknown) => { throw new Error(NO_SE_PUDO, { cause: err }); });
  const lienzo = document.createElement('canvas');
  lienzo.width = LADO;
  lienzo.height = LADO;
  const lado = Math.min(imagen.width, imagen.height);
  const dibujo = lienzo.getContext('2d');
  if (!dibujo) throw new Error(NO_SE_PUDO);
  // Fondo blanco: un PNG transparente quedaría negro.
  dibujo.fillStyle = 'white';
  dibujo.fillRect(0, 0, LADO, LADO);
  dibujo.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, LADO, LADO);
  imagen.close();
  return new Promise((listo, falla) => {
    lienzo.toBlob((b) => (b ? listo(b) : falla(new Error(NO_SE_PUDO))), 'image/jpeg', CALIDAD);
  });
}
