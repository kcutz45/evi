/**
 * mensajePedido.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Arma el texto de un pedido para mandarlo al proveedor
 *            («• 100 fardos — Coca Cola Jumbo», con sus bonificaciones,
 *            la fecha y la nota) y el enlace de WhatsApp con ese texto.
 *
 * POR QUÉ EXISTE: ERP_PEDIDOS.md, parte C: a quien se le pide por
 *            WhatsApp había que escribirle todo a mano. EVI solo deja el
 *            mensaje escrito: el dueño lo revisa y lo envía. Si ya llegó
 *            una parte, el texto pide solo lo que falta. Funciones puras.
 *
 * DEPENDE DE: lib/pedidos.ts, lib/calendarioPedidos.ts, lib/unidadesRecepcion.ts,
 *             lib/constants.ts
 * USADO EN:   components/erp/compras/pedidos/HojaMandarPedido.tsx
 * ---------------------------------------------------------------
 */
import { textoDiaLargo } from '@/lib/calendarioPedidos';
import { CODIGO_PAIS_GT, DIGITOS_TELEFONO_GT, MIN_DIGITOS_INTERNACIONAL } from '@/lib/constants';
import { pendienteDe } from '@/lib/pedidos';
import { nombreConSabor } from '@/lib/sabores';
import { enPlural } from '@/lib/unidadesRecepcion';
import type { Producto } from '@/types/catalogo';
import type { LineaPedido, Pedido } from '@/types/pedidos';

export interface DatosMensaje {
  pedido: Pedido;
  porVariante: Map<string, Producto>;
  empresa: string;
  // A quién se le habla (contacto del proveedor); puede faltar.
  contacto: string | null;
}

// «100 fardos de Coca Cola Jumbo» → aquí «100 fardos — Coca Cola Jumbo».
function cantidadDe(l: LineaPedido, porVariante: Map<string, Producto>): { cuanto: string; producto: string } | null {
  const falta = pendienteDe(l);
  if (falta <= 0) return null;
  const p = porVariante.get(l.variantId);
  const pres = p?.presentaciones.find((x) => x.id === l.presentacionId)?.nombre.toLowerCase() ?? '';
  const producto = p ? nombreConSabor(p, l.variantId) : 'Producto';
  return { cuanto: `${falta.toLocaleString('es-GT')} ${enPlural(falta, pres)}`.trim(), producto };
}

// Cada línea pagada con sus bonificaciones debajo.
function renglones(pedido: Pedido, porVariante: Map<string, Producto>): string[] {
  const bonos = pedido.lineas.filter((l) => l.bonificacion);
  return pedido.lineas.filter((l) => !l.bonificacion).flatMap((l) => {
    const pagado = cantidadDe(l, porVariante);
    if (!pagado) return [];
    const extras = bonos.filter((b) => b.de === l.id).flatMap((b) => {
      const x = cantidadDe(b, porVariante);
      if (!x) return [];
      return [x.producto === pagado.producto ? `   + ${x.cuanto} de bonificación` : `   + ${x.cuanto} de ${x.producto} (bonificación)`];
    });
    return [`• ${pagado.cuanto} — ${pagado.producto}`, ...extras];
  });
}

export function textoPedido({ pedido, porVariante, empresa, contacto }: DatosMensaje): string {
  const parcial = pedido.lineas.some((l) => l.recibido > 0);
  const saludo = contacto?.trim() ? `Buen día, ${contacto.trim()}.` : 'Buen día.';
  const intro = parcial
    ? `Del pedido ${pedido.numero} de ${empresa} todavía nos falta:`
    : `Le mando el pedido ${pedido.numero} de ${empresa}:`;
  const nota = pedido.notas?.trim() ? [`Nota: ${pedido.notas.trim()}`] : [];
  return [saludo, intro, '', ...renglones(pedido, porVariante), '', `Lo esperamos el ${textoDiaLargo(pedido.llega)}.`, ...nota, 'Gracias.'].join('\n');
}

const digitosDe = (telefono: string | null) => (telefono ?? '').replace(/\D/g, '');

// Solo dígitos y con 502 si es un número de Guatemala (8 dígitos); null si
// no parece un número (9 dígitos: le sobra o le falta uno).
export function numeroWhatsApp(telefono: string | null): string | null {
  const digitos = digitosDe(telefono);
  if (digitos.length === DIGITOS_TELEFONO_GT) return `${CODIGO_PAIS_GT}${digitos}`;
  return digitos.length >= MIN_DIGITOS_INTERNACIONAL ? digitos : null;
}

// Ayuda bajo el campo del WhatsApp.
export function ayudaNumero(telefono: string): { texto: string; mal: boolean } {
  if (numeroWhatsApp(telefono)) return { texto: 'Se abre el chat con este número.', mal: false };
  if (digitosDe(telefono) === '') return { texto: 'Sin número: WhatsApp te deja elegir el chat.', mal: false };
  return { texto: `Revisá el número: en Guatemala son ${DIGITOS_TELEFONO_GT} dígitos. Si lo dejás así, WhatsApp te deja elegir el chat.`, mal: true };
}

// Sin número, WhatsApp deja elegir el chat.
export function enlaceWhatsApp(telefono: string | null, texto: string): string {
  const numero = numeroWhatsApp(telefono);
  return `https://wa.me/${numero ?? ''}?text=${encodeURIComponent(texto)}`;
}
