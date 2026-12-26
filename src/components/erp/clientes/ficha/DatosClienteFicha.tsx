/**
 * DatosClienteFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Datos: contacto y crédito del cliente, cada uno con su botón para cambiarlo.
 *
 * POR QUÉ EXISTE: Separa la consulta de la edición, que se hace en su hoja.
 *
 * DEPENDE DE: lib/fiado.ts, types/clientes.ts
 * USADO EN:   PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
import { enPlural } from '@/lib/catalogo';
import { esSinNit } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { DatosCliente } from '@/types/clientes';
import { SIN_DATO, TarjetaDatos } from '../../ficha/TarjetaDatos';

interface DatosClienteFichaProps { c: DatosCliente; onDatos: () => void; onCredito?: () => void }

export function DatosClienteFicha({ c, onDatos, onCredito }: DatosClienteFichaProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <TarjetaDatos titulo="Datos" onEditar={onDatos} renglones={[
        ['Nombre', c.nombre], ['NIT', esSinNit(c.nit) ? 'CF' : c.nit], ['Teléfono', c.telefono || SIN_DATO], ['Dirección', c.direccion || SIN_DATO],
      ]} />
      {/* Límite, plazo y bloqueo solo los cambia el Dueño. */}
      <TarjetaDatos titulo="Crédito" onEditar={onCredito} renglones={[
        ['Estado', c.bloqueado ? 'Bloqueado' : c.limite > 0 ? 'Activo' : 'Sin crédito'],
        ['Límite', formatCurrency(c.limite)],
        ['Plazo', c.dias > 0 ? `${c.dias} ${enPlural(c.dias, 'día')}` : 'Sin plazo fijo'],
      ]} />
    </div>
  );
}
