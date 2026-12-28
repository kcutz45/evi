/**
 * PerfilProveedor.tsx
 *
 * PROPÓSITO:  Tarjeta de presentación del proveedor: quién atiende, teléfono, NIT, cómo
 *             factura, qué días se le pide y lo que se le debe.
 * POR QUÉ EXISTE: El dueño pidió la ficha del proveedor con el diseño de la del cliente
 *             (26-dic-2026).
 * DEPENDE DE: components/erp/ficha/Avatar.tsx, lib/proveedores.ts, lib/calendarioPedidos.ts
 * USADO EN:   compras/proveedor/PantallaProveedor.tsx
 */
import { CalendarClock, IdCard, Phone, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { resumenPedido } from '@/lib/calendarioPedidos';
import { esSinNit } from '@/lib/fiado';
import { TEXTO_DOCUMENTO, textoCredito } from '@/lib/proveedores';
import type { Proveedor } from '@/types/compras';
import { Avatar } from '../../ficha/Avatar';
import { CabeceraFicha, SIN_DATO, type DatoFicha } from '../../ficha/CabeceraFicha';
import { EstadoPunto } from '../../ficha/EstadoPunto';

function datosDe(p: Proveedor): DatoFicha[] {
  return [
    { Icon: Phone, texto: 'Teléfono', valor: p.telefono || SIN_DATO, href: p.telefono ? `tel:${p.telefono}` : undefined, copiar: true, whatsapp: true },
    { Icon: IdCard, texto: 'NIT', valor: p.nit, corto: `NIT ${p.nit}`, copiar: !esSinNit(p.nit) },
    { Icon: UserRound, texto: 'Vendedor', valor: p.contacto || SIN_DATO },
    { Icon: CalendarClock, texto: 'Días de pedido', valor: resumenPedido(p.pedido) },
  ];
}

export function PerfilProveedor({ p, resumen }: { p: Proveedor; resumen: ReactNode }) {
  return (
    <CabeceraFicha etiqueta="Datos del proveedor" imagen={<Avatar nombre={p.nombre} grande />} titulo={p.nombre}
      subtitulo={`${textoCredito(p.diasCredito)} · ${TEXTO_DOCUMENTO[p.documento].nombre}`} datos={datosDe(p)} resumen={resumen}
      estado={<EstadoPunto texto={p.archivado ? 'Archivado' : 'Activo'} punto={p.archivado ? 'bg-muted' : 'bg-mint-dark'} />} />
  );
}
