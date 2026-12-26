/**
 * TicketPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Dibuja el ticket del pedido como SVG puro (ancho de
 *            impresora de 80 mm) con atributos explícitos, sin clases
 *            Tailwind internas, siempre en papel claro y legible en el
 *            celular del proveedor.
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 102): hooks/useCompartirTicket.ts
 *            serializa este <svg> fuera de la página para convertirlo en
 *            PNG y compartirlo por WhatsApp o descargarlo.
 *
 * DEPENDE DE: lib/formatCurrency.ts, styles/tokens.ts,
 *             ./datosTicketPedido.ts
 * USADO EN:   components/erp/compras/pedidos/HojaMandarPedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { forwardRef } from 'react';
import { formatCurrency } from '@/lib/formatCurrency';
import { marca } from '@/styles/tokens';
import { envolverTexto, type LineaTicketPedido } from './datosTicketPedido';

export interface TicketPedidoProps {
  negocio: string;
  numero: string;
  fecha: string;
  proveedor: string;
  esperado: string;
  lineas: LineaTicketPedido[];
  conPrecios: boolean;
  total?: number;
  nota?: string | null;
  className?: string;
}

const ANCHO = 384;
const MARGEN = 24;
const FUENTE = 'Outfit, Arial, sans-serif';
const COLOR_PAPEL = 'white';
const COLOR_TINTA = marca.carbon;
const COLOR_SUAVE = marca.carbonSoft;
const COLOR_LINEA = marca.mutedFaint;
const ALTO_LINEA = 20;

interface BloqueLinea {
  y: number;
  renglonesNombre: string[];
  detalle: string;
  precio?: string;
  bonificacion: boolean;
}

function calcularDisposicion(props: TicketPedidoProps) {
  const maxNombre = props.conPrecios ? 26 : 34;
  let y = 176;
  const bloques: BloqueLinea[] = props.lineas.map((l) => {
    const renglonesNombre = envolverTexto(l.producto, maxNombre);
    const detalle = `${l.cantidad} ${l.presentacion}`;
    const precio = props.conPrecios ? (l.bonificacion ? 'Bonif.' : formatCurrency(l.precio ?? 0)) : undefined;
    const bloque: BloqueLinea = { y, renglonesNombre, detalle, precio, bonificacion: Boolean(l.bonificacion) };
    y += renglonesNombre.length * ALTO_LINEA + 28;
    return bloque;
  });
  const yTotal = y + 6;
  if (props.conPrecios) y += 52;
  const notaRenglones = props.nota?.trim() ? envolverTexto(`Nota: ${props.nota.trim()}`, 36) : [];
  const yNota = y + 10;
  if (notaRenglones.length > 0) y += 16 + notaRenglones.length * 18;
  const yPie = y + 26;
  return { bloques, yTotal, notaRenglones, yNota, yPie, alto: yPie + 46 };
}

function CabeceraSvg({ negocio, numero, fecha, proveedor, esperado }: Pick<TicketPedidoProps, 'negocio' | 'numero' | 'fecha' | 'proveedor' | 'esperado'>) {
  const lineasProv = envolverTexto(proveedor, 28);
  const provTexto = lineasProv.length > 1 ? `${lineasProv[0]}…` : proveedor;
  return (
    <g>
      <rect x={0} y={0} width={ANCHO} height={6} fill={marca.primary} />
      <text x={ANCHO / 2} y={38} textAnchor="middle" fontFamily={FUENTE} fontSize={20} fontWeight={700} fill={COLOR_TINTA}>
        {negocio.slice(0, 32)}
      </text>
      <text x={ANCHO / 2} y={62} textAnchor="middle" fontFamily={FUENTE} fontSize={14} fontWeight={700} fill={marca.primary} letterSpacing={1.4}>
        PEDIDO {numero}
      </text>
      {fecha && (
        <text x={ANCHO / 2} y={82} textAnchor="middle" fontFamily={FUENTE} fontSize={12} fill={COLOR_SUAVE} fillOpacity={0.78}>
          {fecha}
        </text>
      )}
      <line x1={MARGEN} y1={98} x2={ANCHO - MARGEN} y2={98} stroke={COLOR_LINEA} strokeWidth={1} strokeDasharray="4 4" />
      <text x={MARGEN} y={120} fontFamily={FUENTE} fontSize={12} fill={COLOR_SUAVE} fillOpacity={0.72}>Proveedor:</text>
      <text x={ANCHO - MARGEN} y={120} textAnchor="end" fontFamily={FUENTE} fontSize={14} fontWeight={700} fill={COLOR_TINTA}>{provTexto}</text>
      <text x={MARGEN} y={142} fontFamily={FUENTE} fontSize={12} fill={COLOR_SUAVE} fillOpacity={0.72}>Entrega:</text>
      <text x={ANCHO - MARGEN} y={142} textAnchor="end" fontFamily={FUENTE} fontSize={13} fontWeight={600} fill={COLOR_TINTA}>{esperado}</text>
      <line x1={MARGEN} y1={156} x2={ANCHO - MARGEN} y2={156} stroke={COLOR_TINTA} strokeWidth={1.5} />
    </g>
  );
}

function FilaSvg({ b }: { b: BloqueLinea }) {
  const yDetalle = b.y + b.renglonesNombre.length * ALTO_LINEA;
  return (
    <g>
      {b.renglonesNombre.map((linea, idx) => (
        <text key={`${linea}-${idx}`} x={MARGEN} y={b.y + 14 + idx * ALTO_LINEA} fontFamily={FUENTE} fontSize={15} fontWeight={600} fill={COLOR_TINTA}>
          {linea}
        </text>
      ))}
      <text x={MARGEN} y={yDetalle + 13} fontFamily={FUENTE} fontSize={13} fill={b.bonificacion ? marca.mintInk : COLOR_SUAVE} fillOpacity={b.bonificacion ? 0.9 : 0.78}>
        {b.bonificacion ? `+ ${b.detalle}` : b.detalle}
      </text>
      {b.precio && (
        <text x={ANCHO - MARGEN} y={b.y + 14} textAnchor="end" fontFamily={FUENTE} fontSize={14} fontWeight={700} fill={b.bonificacion ? marca.mintInk : COLOR_TINTA}>
          {b.precio}
        </text>
      )}
      <line x1={MARGEN} y1={yDetalle + 22} x2={ANCHO - MARGEN} y2={yDetalle + 22} stroke={COLOR_LINEA} strokeWidth={0.75} strokeOpacity={0.6} />
    </g>
  );
}

function PieSvg({ yTotal, total, conPrecios, notaRenglones, yNota, yPie }: {
  yTotal: number;
  total: number;
  conPrecios: boolean;
  notaRenglones: string[];
  yNota: number;
  yPie: number;
}) {
  return (
    <g>
      {conPrecios && (
        <g>
          <text x={MARGEN} y={yTotal + 24} fontFamily={FUENTE} fontSize={15} fontWeight={700} fill={COLOR_TINTA}>TOTAL ESTIMADO</text>
          <text x={ANCHO - MARGEN} y={yTotal + 24} textAnchor="end" fontFamily={FUENTE} fontSize={20} fontWeight={700} fill={COLOR_TINTA}>
            {formatCurrency(total)}
          </text>
          <line x1={MARGEN} y1={yTotal + 38} x2={ANCHO - MARGEN} y2={yTotal + 38} stroke={COLOR_TINTA} strokeWidth={1.5} />
        </g>
      )}
      {notaRenglones.map((r, i) => (
        <text key={`${r}-${i}`} x={MARGEN} y={yNota + 12 + i * 18} fontFamily={FUENTE} fontSize={12} fill={COLOR_SUAVE} fillOpacity={0.82}>
          {r}
        </text>
      ))}
      <line x1={MARGEN} y1={yPie - 12} x2={ANCHO - MARGEN} y2={yPie - 12} stroke={COLOR_LINEA} strokeWidth={1} strokeDasharray="3 4" />
      <text x={ANCHO / 2} y={yPie + 10} textAnchor="middle" fontFamily={FUENTE} fontSize={12} fontWeight={600} fill={COLOR_SUAVE} fillOpacity={0.55}>
        Hecho con EVI
      </text>
      <text x={ANCHO / 2} y={yPie + 28} textAnchor="middle" fontFamily={FUENTE} fontSize={11} fill={COLOR_SUAVE} fillOpacity={0.45}>
        ¡Gracias por su atención!
      </text>
    </g>
  );
}

export const TicketPedido = forwardRef<SVGSVGElement, TicketPedidoProps>(function TicketPedido(props, ref) {
  const d = calcularDisposicion(props);
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${ANCHO} ${d.alto}`}
      role="img"
      aria-label={`Ticket del pedido ${props.numero} para ${props.proveedor}`}
      className={props.className}
    >
      <rect x={0} y={0} width={ANCHO} height={d.alto} fill={COLOR_PAPEL} />
      <CabeceraSvg negocio={props.negocio} numero={props.numero} fecha={props.fecha} proveedor={props.proveedor} esperado={props.esperado} />
      {d.bloques.map((b, i) => <FilaSvg key={`${b.detalle}-${i}`} b={b} />)}
      <PieSvg
        yTotal={d.yTotal}
        total={props.total ?? 0}
        conPrecios={props.conPrecios}
        notaRenglones={d.notaRenglones}
        yNota={d.yNota}
        yPie={d.yPie}
      />
    </svg>
  );
});
