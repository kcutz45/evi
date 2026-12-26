/**
 * DatosProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Datos: contacto, condiciones y días de pedido del proveedor; permite archivarlo.
 *
 * POR QUÉ EXISTE: Separa la consulta de la edición, que se hace en HojaProveedor.
 *
 * DEPENDE DE: ficha/TarjetaDatos.tsx, lib/proveedores.ts, lib/calendarioPedidos.ts
 * USADO EN:   PantallaProveedor.tsx
 * ---------------------------------------------------------------
 */
import { Archive, ArchiveRestore } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { resumenPedido, TEXTO_FORMA } from '@/lib/calendarioPedidos';
import { TEXTO_DOCUMENTO, textoCredito } from '@/lib/proveedores';
import type { Proveedor } from '@/types/compras';
import { SIN_DATO, TarjetaDatos } from '../../ficha/TarjetaDatos';

interface DatosProveedorProps {
  p: Proveedor;
  // Sin permiso de editar no llegan.
  onEditar?: () => void;
  onArchivar?: () => void;
}

export function DatosProveedor({ p, onEditar, onArchivar }: DatosProveedorProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <TarjetaDatos titulo="Datos" onEditar={onEditar} renglones={[
          ['Nombre', p.nombre], ['NIT', p.nit], ['Contacto', p.contacto || SIN_DATO], ['Teléfono', p.telefono || SIN_DATO],
        ]} />
        <TarjetaDatos titulo="Condiciones y pedidos" onEditar={onEditar} renglones={[
          ['Pago', textoCredito(p.diasCredito)], ['Documento', TEXTO_DOCUMENTO[p.documento].nombre],
          ['Forma de pedido', TEXTO_FORMA[p.pedido.forma].nombre], ['Días', resumenPedido(p.pedido)],
        ]} />
      </div>
      {onArchivar && (
        <Button variant="soft" className="w-full sm:w-fit" onClick={onArchivar}
          icon={p.archivado ? <ArchiveRestore size={16} aria-hidden /> : <Archive size={16} aria-hidden />}>
          {p.archivado ? 'Recuperar proveedor' : 'Archivar proveedor'}
        </Button>
      )}
    </div>
  );
}
