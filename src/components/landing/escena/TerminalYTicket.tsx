/**
 * TerminalYTicket.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La terminal de cobro de la portada y el ticket que va saliendo.
 *
 * POR QUÉ EXISTE: Es el momento de la venta en el recorrido. El recorte hace que el
 *            ticket salga de la ranura y no aparezca de golpe.
 *
 * DEPENDE DE: PiezaMovil, components/landing/escena/Mercaderia.tsx (degradados)
 * USADO EN:   components/landing/escena/EscenaPortada.tsx
 * ---------------------------------------------------------------
 */

import { PiezaMovil } from './PiezaMovil';

const LINEAS = [
  { cantidad: '2 u', nombre: 'Jarabe', total: 'Q90.00' },
  { cantidad: '1 caja', nombre: 'Tabletas', total: 'Q64.50' },
  { cantidad: '4 u', nombre: 'Bebida', total: 'Q32.00' },
];
const TECLAS = Array.from({ length: 12 }, (_, i) => ({ x: 296 + (i % 3) * 74, y: 594 + Math.floor(i / 3) * 40, id: i }));

export function TerminalYTicket() {
  return (
    <>
      <clipPath id="ranura"><rect x="0" y="-200" width="800" height="634" /></clipPath>
      <g clipPath="url(#ranura)"><PiezaMovil nombre="ticket"><Ticket /></PiezaMovil></g>
      <PiezaMovil nombre="terminal"><Terminal /></PiezaMovil>
    </>
  );
}

function Ticket() {
  return (
    <g>
      <path d="M256 70 l18 14 18-14 18 14 18-14 18 14 18-14 18 14 18-14 18 14 18-14 18 14 18-14 18 14 18-14 18 14 18-14 V440 H256z" className="fill-white" />
      <text x="400" y="130" textAnchor="middle" className="fill-noche text-[27px] font-semibold">Su tienda</text>
      <path d="M280 152 H520 M280 296 H520" strokeWidth="2" strokeDasharray="6 6" className="stroke-cielo-claro" />
      {LINEAS.map((l, i) => (
        <g key={l.nombre} className="fill-noche text-[18px]">
          <text x="280" y={186 + i * 38}>{l.cantidad}</text>
          <text x="346" y={186 + i * 38}>{l.nombre}</text>
          <text x="520" y={186 + i * 38} textAnchor="end">{l.total}</text>
        </g>
      ))}
      <text x="280" y="340" className="fill-noche text-[22px] font-medium">Total</text>
      <text x="520" y="340" textAnchor="end" className="fill-primary text-[29px] font-bold">Q186.50</text>
      <text x="400" y="384" textAnchor="middle" className="fill-primary text-[18px]">Gracias por su compra</text>
    </g>
  );
}

function Terminal() {
  return (
    <g>
      <path d="M262 420 H538 Q566 420 570 448 L590 736 Q592 770 558 770 H242 Q208 770 210 736 L230 448 Q234 420 262 420z" fill="url(#v-equipo)" />
      <rect x="250" y="428" width="300" height="12" rx="6" className="fill-noche" />
      <rect x="262" y="462" width="276" height="106" rx="16" className="fill-cielo-palido" />
      <text x="284" y="500" className="fill-primary text-[20px] font-medium">Venta cobrada</text>
      <text x="284" y="544" className="fill-noche text-[36px] font-bold">Q186.50</text>
      <circle cx="496" cy="514" r="24" className="fill-mint" />
      <path d="M485 514l8 9 15-17" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" className="stroke-mint-ink" />
      {TECLAS.map((k) => <rect key={k.id} x={k.x} y={k.y} width="60" height="29" rx="9" className={k.id === TECLAS.length - 1 ? 'fill-mint' : 'fill-white/20'} />)}
    </g>
  );
}
