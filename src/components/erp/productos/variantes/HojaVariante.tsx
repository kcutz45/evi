/**
 * HojaVariante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para agregar o corregir una variante: nombre y, por
 *            cada presentación, un código de barras y un precio propio
 *            (vacío = el mismo precio que las demás).
 *
 * POR QUÉ EXISTE: Pedido del cliente (17-dic-2026): cada sabor tiene sus
 *            propios códigos (QR o barras) y hay sabores que cuestan distinto.
 *
 * DEPENDE DE: hooks/useVarianteProducto.ts (vía props), components/ui/{Hoja,Input,Button}
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useEjemplos } from '@/hooks/useEjemplos';
import type { useVarianteProducto } from '@/hooks/useVarianteProducto';
import { escribirMonto, formatCurrency } from '@/lib/formatCurrency';
import { pideNombrePrincipal } from '@/lib/variantes';
import type { Producto } from '@/types/catalogo';

type Hoja = ReturnType<typeof useVarianteProducto>;

function Presentacion({ h, x }: { h: Hoja; x: Producto['presentaciones'][number] }) {
  const falta = h.intento ? h.faltas[`precio:${x.id}`] : undefined;
  return (
    <fieldset className="flex flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line">
      <legend className="sr-only">{x.nombre}</legend>
      <p aria-hidden className="text-sm font-semibold text-dark">{x.nombre}</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Input label="Código de barras (opcional)" value={h.forma.codigos[x.id] ?? ''} autoComplete="off"
          onChange={(e) => h.cambiarCodigo(x.id, e.target.value)} hint="Escanee o ingrese el código de esta variante" />
        {h.puedePrecios && (
          <Input label="Precio propio (opcional)" inputMode="decimal" value={h.forma.precios[x.id] ?? ''} error={falta}
            onChange={(e) => h.cambiarPrecio(x.id, escribirMonto(e.target.value, h.forma.precios[x.id] ?? ''))}
            icon={<span className="text-sm font-medium text-muted">Q</span>}
            hint={x.precio === null ? 'Vacío: sin precio' : `Vacío: ${formatCurrency(x.precio)}, como las demás`} />
        )}
      </div>
    </fieldset>
  );
}

export function HojaVariante({ h, producto }: { h: Hoja; producto: Producto }) {
  const { variante } = useEjemplos();
  const nueva = h.varianteId === null;
  const principal = pideNombrePrincipal(producto, h.varianteId);
  return (
    <Hoja titulo={nueva ? 'Agregar variante' : 'Corregir variante'} subtitulo={producto.nombre} onCerrar={h.cerrar} onEnviar={h.guardar} tamano="medio">
      {principal && (
        <Input label="¿Cómo se llama la que ya tiene?" value={h.forma.nombrePrincipal} autoFocus autoComplete="off"
          onChange={(e) => h.cambiar({ nombrePrincipal: e.target.value })} error={h.intento ? h.faltas.nombrePrincipal : undefined}
          hint="Conserva su existencia y sus códigos." />
      )}
      <Input label={nueva ? 'Nombre de la variante nueva' : 'Nombre'} value={h.forma.nombre} autoFocus={!principal} autoComplete="off"
        onChange={(e) => h.cambiar({ nombre: e.target.value })} error={h.intento ? h.faltas.nombre : undefined} placeholder={`Ej. ${variante}`} />
      {producto.presentaciones.map((x) => <Presentacion key={x.id} h={h} x={x} />)}
      {!nueva && <p className="text-xs font-normal text-muted">Los códigos que ingrese se agregan a los que ya tiene. Para quitar uno, utilice «Códigos de barras» más abajo en la ficha.</p>}
      {h.error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{h.error}</p>}
      <Button type="submit" size="lg" fullWidth disabled={h.enviando}>{h.enviando ? 'Guardando…' : nueva ? 'Agregar variante' : 'Guardar cambios'}</Button>
    </Hoja>
  );
}
