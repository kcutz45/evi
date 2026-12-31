/**
 * barraInicial.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Marca en <html> cómo dejó la persona la barra lateral
 *            (escondida o compacta) ANTES de pintar la página.
 *
 * POR QUÉ EXISTE: El servidor no conoce la preferencia y siempre manda la
 *            barra ancha: al recargar aparecía un instante y luego se
 *            quitaba (dueño, 31-dic-2026). La marca solo dura hasta que
 *            React toma el control; después manda useBarraCompacta.
 *
 * USADO EN:   app/layout.tsx, hooks/useBarraCompacta.ts
 * ---------------------------------------------------------------
 */

// Donde guarda useBarraCompacta; BarraErp lee la marca con [data-barra=…].
export const CLAVE_BARRA = 'evi-barra';

export function quitarMarcaBarra(): void {
  document.documentElement.removeAttribute('data-barra');
}

// Corre en <head>: no puede importar nada.
export const SCRIPT_BARRA = `(function(){try{var g=JSON.parse(localStorage.getItem('${CLAVE_BARRA}')||'null'),s=g&&g.state;
if(s&&(s.oculta||s.compacta))document.documentElement.setAttribute('data-barra',s.oculta?'oculta':'compacta');}catch(e){}})();`;
