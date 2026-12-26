/**
 * PerfilProveedor.tsx
 *
 * PROPÓSITO:  Tarjeta de presentación del proveedor: quién atiende, teléfono, NIT, cómo
 *             factura y qué días se le pide.
 * POR QUÉ EXISTE: El dueño pidió la ficha del proveedor con el diseño de la del cliente
 *             (26-dic-2026).
 * DEPENDE DE: components/erp/ficha/Avatar.tsx, lib/proveedores.ts, lib/calendarioPedidos.ts
 * USADO EN:   compras/proveedor/PantallaProveedor.tsx
 */
import { Archive, ArchiveRestore, CalendarClock, CreditCard, FileText, IdCard, PencilLine, Phone, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { resumenPedido } from '@/lib/calendarioPedidos';
import { TEXTO_DOCUMENTO, textoCredito } from '@/lib/proveedores';
import type { Proveedor } from '@/types/compras';
import { Avatar } from '../../ficha/Avatar';
import { CabeceraFicha, SIN_DATO, type DatoFicha } from '../../ficha/CabeceraFicha';

interface PerfilProveedorProps { p: Proveedor; saldo: ReactNode; onEditar?: () => void; onArchivar?: () => void }

function datosDe(p: Proveedor): DatoFicha[] {
  return [
    { Icon: UserRound, texto: 'Vendedor', valor: p.contacto || SIN_DATO },
    { Icon: Phone, texto: 'Teléfono', valor: p.telefono || SIN_DATO, href: p.telefono ? `tel:${p.telefono}` : undefined },
    { Icon: IdCard, texto: 'NIT', valor: p.nit },
    { Icon: CreditCard, texto: 'Forma de pago', valor: textoCredito(p.diasCredito) },
    { Icon: FileText, texto: 'Comprobante', valor: TEXTO_DOCUMENTO[p.documento].nombre },
    { Icon: CalendarClock, texto: 'Días de pedido', valor: resumenPedido(p.pedido) },
  ];
}

export function PerfilProveedor({ p, saldo, onEditar, onArchivar }: PerfilProveedorProps) {
  return (
    <CabeceraFicha etiqueta="Datos del proveedor" imagen={<Avatar nombre={p.nombre} grande />} titulo={p.nombre} datos={datosDe(p)} resumen={saldo}
      insignias={<Badge tone={p.archivado ? 'neutral' : 'mint'}>{p.archivado ? 'Archivado' : 'Activo'}</Badge>}
      acciones={(onEditar || onArchivar) && (
        <>
          {onEditar && <Button variant="soft" icon={<PencilLine size={15} aria-hidden />} onClick={onEditar}>Editar datos</Button>}
          {onArchivar && <Button variant="soft" icon={p.archivado ? <ArchiveRestore size={15} aria-hidden /> : <Archive size={15} aria-hidden />} onClick={onArchivar}>{p.archivado ? 'Recuperar' : 'Archivar'}</Button>}
        </>
      )} />
  );
}
