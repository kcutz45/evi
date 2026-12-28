/**
 * PerfilCliente.tsx
 *
 * PROPÓSITO:  Tarjeta de perfil: quién es el cliente, cómo contactarlo y con
 *             qué precio se le vende. El saldo va en el lateral.
 * POR QUÉ EXISTE: La ficha no se entendía (dueño, 26-dic-2026): los datos estaban
 *             en una línea y el crédito en otra pestaña.
 * DEPENDE DE: ./FotoCliente.tsx, EstadoCliente.tsx, lib/fiado.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 */
import { IdCard, MapPin, PencilLine, Phone, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { esSinNit } from '@/lib/fiado';
import type { FotoDeCliente } from '@/hooks/useFotosClientes';
import type { DatosCliente } from '@/types/clientes';
import { CabeceraFicha, SIN_DATO, type DatoFicha } from '../../ficha/CabeceraFicha';
import { EstadoCliente } from '../EstadoCliente';
import { FotoCliente } from './FotoCliente';

interface PerfilClienteProps { c: DatosCliente; debe: number; vencido: number; tipoPrecio: string; foto: FotoDeCliente; onDatos: () => void }

function datosDe(c: DatosCliente, tipoPrecio: string): DatoFicha[] {
  return [
    { Icon: Phone, texto: 'Teléfono', valor: c.telefono || SIN_DATO, href: c.telefono ? `tel:${c.telefono}` : undefined },
    { Icon: IdCard, texto: 'NIT', valor: esSinNit(c.nit) ? 'CF' : c.nit },
    { Icon: Tag, texto: 'Tipo de precio', valor: tipoPrecio },
    { Icon: MapPin, texto: 'Dirección', valor: c.direccion || SIN_DATO },
  ];
}

export function PerfilCliente({ c, debe, vencido, tipoPrecio, foto, onDatos }: PerfilClienteProps) {
  return (
    <CabeceraFicha etiqueta="Datos del cliente" imagen={<FotoCliente nombre={c.nombre} foto={foto} />} titulo={c.nombre} datos={datosDe(c, tipoPrecio)}
      insignias={(
        <>
          <EstadoCliente debe={debe} vencido={vencido} bloqueado={c.bloqueado} />
          {c.archivado && <Badge tone="neutral">Archivado</Badge>}
        </>
      )}
      acciones={<Button variant="soft" icon={<PencilLine size={15} aria-hidden />} onClick={onDatos}>Editar datos</Button>} />
  );
}
