/**
 * HojaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para crear o editar un proveedor: nombre, NIT (o CF),
 *            teléfono, a quién se le habla, a cuántos días se le paga y
 *            qué documento da (factura, de pequeño contribuyente o nada) y
 *            cómo y cuándo se le pide (CamposPedido).
 *
 * POR QUÉ EXISTE: Se abre desde Proveedores y desde la recepción
 *            ("el camión ya llegó y el proveedor no está"): se crea ahí
 *            mismo sin perder lo que ya se anotó. Solo pinta; guardar
 *            lo hace hooks/useProveedores.ts.
 *
 *            Si el NIT ya es de otro proveedor, lo dice mientras se escribe
 *            y ofrece usar ese en vez de crear un duplicado.
 *
 * USADO EN:   app/(erp)/compras/proveedores/page.tsx, app/(erp)/compras/pedidos/page.tsx,
 *             components/erp/compras/recepcion/PasosInicioRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Copy } from 'lucide-react';
import { useState } from 'react';
import { FormAlert } from '@/components/auth/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import type { ErroresProveedor, ResultadoProveedor } from '@/hooks/useProveedores';
import { cn } from '@/lib/cn';
import { aForma, FORMA_PROVEEDOR_VACIA, nitRepetido, TEXTO_DOCUMENTO } from '@/lib/proveedores';
import type { DocumentoProveedor, FormaProveedorDatos, Proveedor } from '@/types/compras';
import { CamposPedido } from './CamposPedido';

interface HojaProveedorProps {
  // null = proveedor nuevo.
  proveedor: Proveedor | null;
  enviando: boolean;
  onGuardar: (datos: FormaProveedorDatos) => Promise<ResultadoProveedor>;
  // Recibe el proveedor guardado (la recepción lo deja elegido).
  onListo: (p: Proveedor) => void;
  onCerrar: () => void;
  // Los proveedores que ya hay, para avisar de un NIT repetido.
  existentes?: Proveedor[];
  // Usar (o abrir) el que ya tiene ese NIT. Sin él solo se avisa.
  onUsarExistente?: (p: Proveedor) => void;
  // Un archivado no se puede elegir para recibir, pero sí abrir para editar.
  usaArchivados?: boolean;
  textoUsar?: string;
}

const DOCUMENTOS = Object.keys(TEXTO_DOCUMENTO) as DocumentoProveedor[];

// Se elige una vez: decide si al recibir se le quita el IVA al costo.
function QueDa({ valor, onCambiar }: { valor: DocumentoProveedor; onCambiar: (d: DocumentoProveedor) => void }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-muted">¿Qué ofrece el proveedor en sus compras?</legend>
      <div className="grid grid-cols-3 gap-2">
        {DOCUMENTOS.map((d) => (
          <button key={d} type="button" role="radio" aria-checked={valor === d} onClick={() => onCambiar(d)}
            className={cn('min-h-11 rounded-tile px-2 py-2.5 text-center text-sm font-semibold ring-1 transition', valor === d ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface ring-line hover:ring-dark')}>
            {TEXTO_DOCUMENTO[d].nombre}
          </button>
        ))}
      </div>
      <span className="text-xs font-medium text-muted-soft">{TEXTO_DOCUMENTO[valor].ayuda}</span>
    </fieldset>
  );
}

const textoRepetido = (p: Proveedor) => `Ese NIT ya es de «${p.nombre}»${p.archivado ? ' (archivado)' : ''}.`;

function NitRepetido({ p, texto, onUsar }: { p: Proveedor; texto: string; onUsar?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 rounded-tile bg-gold-soft px-3 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold">
      <Copy size={16} className="flex-none" aria-hidden />
      <span className="min-w-0 flex-1">{textoRepetido(p)} No lo registre dos veces.</span>
      {onUsar && (
        <button type="button" onClick={onUsar} className="min-h-11 rounded-tile bg-surface px-3 text-sm font-semibold text-dark ring-1 ring-gold hover:ring-dark lg:h-9 lg:min-h-0">{texto}</button>
      )}
    </div>
  );
}

export function HojaProveedor({ proveedor, enviando, onGuardar, onListo, onCerrar, existentes = [], onUsarExistente, textoUsar = 'Usar ese', usaArchivados = false }: HojaProveedorProps) {
  const [datos, setDatos] = useState<FormaProveedorDatos>(proveedor ? aForma(proveedor) : FORMA_PROVEEDOR_VACIA);
  const [errores, setErrores] = useState<ErroresProveedor>({});
  const [general, setGeneral] = useState<string | null>(null);
  const campo = (k: Exclude<keyof FormaProveedorDatos, 'documento' | 'pedido'>) => ({
    value: datos[k], error: errores[k],
    onChange: (e: { target: { value: string } }) => setDatos((d) => ({ ...d, [k]: e.target.value })),
  });
  const repetido = nitRepetido(existentes, datos.nit, proveedor?.id ?? null);
  const usar = repetido && onUsarExistente && (usaArchivados || !repetido.archivado) ? () => onUsarExistente(repetido) : undefined;
  const guardar = async () => {
    if (repetido) return setErrores({ nit: textoRepetido(repetido) });
    const r = await onGuardar(datos);
    if (r.ok) return onListo(r.proveedor);
    setErrores(r.errores);
    setGeneral(r.general ?? null);
  };
  return (
    <Hoja titulo={proveedor ? 'Editar proveedor' : 'Nuevo proveedor'} subtitulo="Lo que necesita para pedirle, recibirle y pagarle."
      onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Input label="Nombre" placeholder="Ej. Distribuidora La Fe" autoFocus {...campo('nombre')} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input label="NIT" placeholder="CF o 1234567K" hint="Sin guion. Si no tiene, deje CF." {...campo('nit')} />
        <Input label="Días de crédito" inputMode="numeric" hint="0 = de contado" {...campo('diasCredito')} />
      </div>
      {repetido && <NitRepetido p={repetido} texto={textoUsar} onUsar={usar} />}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input label="Teléfono" inputMode="tel" placeholder="5555 5555" {...campo('telefono')} />
        <Input label="Contacto" placeholder="Persona que atiende" {...campo('contacto')} />
      </div>
      <QueDa valor={datos.documento} onCambiar={(documento) => setDatos((d) => ({ ...d, documento }))} />
      <CamposPedido valor={datos.pedido} error={errores.pedido} onCambiar={(pedido) => setDatos((d) => ({ ...d, pedido }))} />
      <FormAlert message={general} />
      <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar proveedor'}</Button>
    </Hoja>
  );
}
