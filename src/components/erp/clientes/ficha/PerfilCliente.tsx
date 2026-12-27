/**
 * PerfilCliente.tsx
 *
 * PROPÓSITO:  Tarjeta de perfil: quién es el cliente, cómo contactarlo y qué
 *             crédito tiene, con sus botones de editar.
 * POR QUÉ EXISTE: La ficha no se entendía (dueño, 26-dic-2026): los datos estaban
 *             en una línea y el crédito en otra pestaña. Aquí siempre están a la vista.
 * DEPENDE DE: ficha/Avatar.tsx, EstadoCliente.tsx, lib/fiado.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 */
import { CalendarClock, CreditCard, IdCard, MapPin, PencilLine, Phone, Tag } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { enPlural } from '@/lib/catalogo';
import { esSinNit } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { DatosCliente } from '@/types/clientes';
import { Avatar } from '../../ficha/Avatar';
import { CabeceraFicha, SIN_DATO, type DatoFicha } from '../../ficha/CabeceraFicha';
import { EstadoCliente } from '../EstadoCliente';

interface PerfilClienteProps { c: DatosCliente; debe: number; vencido: number; tipoPrecio: string; saldo: ReactNode; onDatos: () => void; onCredito?: () => void }

function datosDe(c: DatosCliente, tipoPrecio: string): DatoFicha[] {
  const credito = c.bloqueado ? 'Bloqueado' : c.limite > 0 ? formatCurrency(c.limite) : 'Sin crédito';
  return [
    { Icon: Phone, texto: 'Teléfono', valor: c.telefono || SIN_DATO, href: c.telefono ? `tel:${c.telefono}` : undefined },
    { Icon: IdCard, texto: 'NIT', valor: esSinNit(c.nit) ? 'CF' : c.nit },
    { Icon: Tag, texto: 'Tipo de precio', valor: tipoPrecio },
    { Icon: CreditCard, texto: 'Límite de crédito', valor: credito },
    { Icon: CalendarClock, texto: 'Plazo para pagar', valor: c.dias > 0 ? `${c.dias} ${enPlural(c.dias, 'día')}` : 'Sin plazo fijo' },
    { Icon: MapPin, texto: 'Dirección', valor: c.direccion || SIN_DATO },
  ];
}

export function PerfilCliente({ c, debe, vencido, tipoPrecio, saldo, onDatos, onCredito }: PerfilClienteProps) {
  return (
    <CabeceraFicha etiqueta="Datos del cliente" imagen={<Avatar nombre={c.nombre} grande />} titulo={c.nombre} datos={datosDe(c, tipoPrecio)} resumen={saldo}
      insignias={(
        <>
          <EstadoCliente debe={debe} vencido={vencido} bloqueado={c.bloqueado} />
          {c.archivado && <Badge tone="neutral">Archivado</Badge>}
        </>
      )}
      acciones={(
        <>
          <Button variant="soft" icon={<PencilLine size={15} aria-hidden />} onClick={onDatos}>Editar datos</Button>
          {/* Límite, plazo y bloqueo solo los cambia el Dueño. */}
          {onCredito && <Button variant="soft" icon={<CreditCard size={15} aria-hidden />} onClick={onCredito}>Editar crédito</Button>}
        </>
      )} />
  );
}
