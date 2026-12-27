/**
 * CajaAbierta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La caja de cartón de la portada, por partes, y las etiquetas que
 *            aparecen al abrirla (existencia, lote y vencimiento).
 *
 * POR QUÉ EXISTE: Las partes van separadas para que la caja se desarme al bajar,
 *            y la mercadería pase entre el fondo y el frente.
 *
 * DEPENDE DE: PiezaMovil, components/landing/escena/Mercaderia.tsx (degradados)
 * USADO EN:   components/landing/escena/EscenaPortada.tsx
 * ---------------------------------------------------------------
 */

import { PiezaMovil } from './PiezaMovil';

export function CajaDetras() {
  return (
    <>
      <PiezaMovil nombre="fondo"><path d="M210 470 L255 410 H545 L590 470 V560 H210z" fill="url(#v-carton-dentro)" /></PiezaMovil>
      <PiezaMovil nombre="solapaIzq"><path d="M210 470 L255 410 L165 372 L112 430z" fill="url(#v-carton)" /></PiezaMovil>
      <PiezaMovil nombre="solapaDer"><path d="M590 470 L545 410 L635 372 L688 430z" fill="url(#v-carton)" /></PiezaMovil>
    </>
  );
}

export function CajaFrente() {
  return (
    <PiezaMovil nombre="frente">
      <path d="M210 470 H590 V690 Q590 704 576 704 H224 Q210 704 210 690z" fill="url(#v-carton)" />
      <path d="M210 470 H590 L612 522 H188z" className="fill-gata-crema" />
      <path d="M188 522 H612" strokeWidth="3" className="stroke-gata-pelo/50" />
      <rect x="372" y="522" width="56" height="182" className="fill-mint/80" />
      <rect x="240" y="584" width="104" height="74" rx="6" className="fill-gata-blanco" />
      <path d="M254 600v42M262 600v42M272 600v42M278 600v42M290 600v42M298 600v42M310 600v42M316 600v42M328 600v42" strokeWidth="4" className="stroke-noche" />
      <path d="M520 600v46M504 614l16-16 16 16M560 600v46M544 614l16-16 16 16" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" className="stroke-gata-pelo-sombra" />
    </PiezaMovil>
  );
}

const ETIQUETAS = [
  { nombre: 'etiqueta1', x: 120, y: 92, titulo: 'Existencia', valor: '128 u', hasta: 'M190 178 V232' },
  { nombre: 'etiqueta2', x: 366, y: 52, titulo: 'Vence', valor: '14/03/2027', hasta: 'M470 138 V212' },
  { nombre: 'etiqueta3', x: 520, y: 168, titulo: 'Lote', valor: 'A-204', hasta: 'M610 254 V262' },
] as const;

export function EtiquetasCaja() {
  return (
    <>
      {ETIQUETAS.map((e) => (
        <PiezaMovil key={e.nombre} nombre={e.nombre}>
          <path d={e.hasta} strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" className="stroke-cielo" />
          <rect x={e.x} y={e.y} width="208" height="86" rx="18" className="fill-white" />
          <text x={e.x + 20} y={e.y + 34} className="fill-primary text-[21px] font-medium">{e.titulo}</text>
          <text x={e.x + 20} y={e.y + 65} className="fill-noche text-[27px] font-semibold">{e.valor}</text>
        </PiezaMovil>
      ))}
    </>
  );
}
