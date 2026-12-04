/**
 * descargarTexto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Baja un texto como archivo desde el navegador (CSV).
 *
 * POR QUÉ EXISTE: El reporte del contador se manda a Excel; el BOM
 *            (\uFEFF) hace que Excel respete tildes y la ñ.
 *
 * USADO EN:   components/erp/reportes/EncabezadoReporte.tsx
 * ---------------------------------------------------------------
 */
export function descargarTexto(nombre: string, contenido: string, tipo = 'text/csv;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob(['\uFEFF' + contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
