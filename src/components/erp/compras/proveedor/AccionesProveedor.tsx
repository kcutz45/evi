/**
 * AccionesProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los botones de la ficha del proveedor: archivar, editar, comprar y pagar.
 *
 * POR QUÉ EXISTE: Un solo botón lleno por pantalla: pagar si se le debe; si no, comprar.
 *
 * DEPENDE DE: components/ui/Button.tsx, lib/routes.ts
 * USADO EN:   compras/proveedor/PantallaProveedor.tsx
 * ---------------------------------------------------------------
 */
import { Archive, ArchiveRestore, Banknote, PencilLine, ShoppingCart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { RUTA_COMPRA_DIRECTA } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';

interface AccionesProveedorProps { p: Proveedor; debe: boolean; puedeComprar: boolean; onEditar?: () => void; onArchivar?: () => void; onPagar: () => void }

export function AccionesProveedor({ p, debe, puedeComprar, onEditar, onArchivar, onPagar }: AccionesProveedorProps) {
  const router = useRouter();
  return (
    <>
      {onArchivar && <Button variant="soft" icon={p.archivado ? <ArchiveRestore size={15} aria-hidden /> : <Archive size={15} aria-hidden />} onClick={onArchivar}><span className="sr-only xl:not-sr-only">{p.archivado ? 'Recuperar' : 'Archivar'}</span></Button>}
      {onEditar && <Button variant="soft" icon={<PencilLine size={15} aria-hidden />} onClick={onEditar}><span className="sr-only sm:not-sr-only">Editar datos</span></Button>}
      {puedeComprar && !p.archivado && <Button variant={debe ? 'soft' : 'primary'} className="px-3 sm:px-4" icon={<ShoppingCart size={16} className="hidden sm:block" aria-hidden />} onClick={() => router.push(`${RUTA_COMPRA_DIRECTA}?proveedor=${p.id}`)}>Comprar</Button>}
      {debe && <Button className="px-3 sm:px-4" icon={<Banknote size={16} className="hidden sm:block" aria-hidden />} onClick={onPagar}>Registrar pago</Button>}
    </>
  );
}
