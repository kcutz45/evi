/**
 * PerfilCliente.tsx
 *
 * PROPÓSITO:  Tarjeta de perfil: quién es el cliente, cómo contactarlo y con
 *             qué precio se le vende, con su saldo al lado.
 * POR QUÉ EXISTE: La ficha no se entendía (dueño, 26-dic-2026): los datos estaban
 *             en una línea y el crédito en otra pestaña.
 * DEPENDE DE: ./FotoCliente.tsx, ficha/CabeceraFicha.tsx, EstadoCliente.tsx, lib/fiado.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 */
import { IdCard, MapPin, Phone, Tag } from 'lucide-react';
import type { ReactNode } from 'react';
import { esSinNit } from '@/lib/fiado';
import type { FotoDeCliente } from '@/hooks/useFotosClientes';
import type { DatosCliente } from '@/types/clientes';
import { CabeceraFicha, SIN_DATO, type DatoFicha } from '../../ficha/CabeceraFicha';
import { EstadoPunto } from '../../ficha/EstadoPunto';
import { EstadoCliente } from '../EstadoCliente';
import { FotoCliente } from './FotoCliente';

interface PerfilClienteProps { c: DatosCliente; debe: number; vencido: number; tipoPrecio: string; foto: FotoDeCliente; resumen: ReactNode }

function datosDe(c: DatosCliente, tipoPrecio: string): DatoFicha[] {
  const sinNit = esSinNit(c.nit);
  return [
    { Icon: Phone, texto: 'Teléfono', valor: c.telefono || SIN_DATO, href: c.telefono ? `tel:${c.telefono}` : undefined, copiar: true, whatsapp: true },
    { Icon: IdCard, texto: 'NIT', valor: sinNit ? 'CF' : c.nit, corto: `NIT ${sinNit ? 'CF' : c.nit}`, copiar: !sinNit },
    { Icon: Tag, texto: 'Tipo de precio', valor: tipoPrecio },
    { Icon: MapPin, texto: 'Dirección', valor: c.direccion || SIN_DATO },
  ];
}

export function PerfilCliente({ c, debe, vencido, tipoPrecio, foto, resumen }: PerfilClienteProps) {
  return (
    <CabeceraFicha etiqueta="Datos del cliente" imagen={<FotoCliente nombre={c.nombre} foto={foto} />} titulo={c.nombre}
      subtitulo={`NIT ${esSinNit(c.nit) ? 'CF' : c.nit} · ${tipoPrecio}`} datos={datosDe(c, tipoPrecio)} resumen={resumen}
      estado={(
        <>
          <EstadoCliente debe={debe} vencido={vencido} bloqueado={c.bloqueado} />
          {c.archivado && <EstadoPunto texto="Archivado" punto="bg-muted" />}
        </>
      )} />
  );
}
