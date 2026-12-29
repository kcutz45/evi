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

import { ChevronDown, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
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
  // Lo que ya se escribió en el buscador.
  nombreInicial?: string;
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
    <label className="flex flex-col gap-1.5 text-sm font-medium text-dark">
      Comprobante que entrega
      <select value={valor} onChange={(e) => { const d = DOCUMENTOS.find((x) => x === e.target.value); if (d) onCambiar(d); }}
        className="h-12 w-full rounded-tile bg-surface px-3 text-base lg:text-sm font-medium ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-primary">
        {DOCUMENTOS.map((d) => <option key={d} value={d}>{TEXTO_DOCUMENTO[d].nombre}</option>)}
      </select>
    </label>
  );
}

// Lo que se puede completar después no estorba al crear uno rápido.
function MasDatos({ abierto, onAlternar, children }: { abierto: boolean; onAlternar: () => void; children: ReactNode }) {
  return (
    <div className="rounded-card ring-1 ring-line">
      <button type="button" aria-expanded={abierto} onClick={onAlternar}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-card px-3.5 py-2 text-left hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span><span className="block text-sm font-semibold text-dark">Facturación, crédito y días de pedido</span><span className="block text-xs text-muted">Opcional. Puede completarlo después.</span></span>
        <ChevronDown size={18} className={cn('flex-none text-muted transition-transform', abierto && 'rotate-180')} aria-hidden />
      </button>
      {abierto && <div className="flex flex-col gap-4 border-t border-line p-3.5 motion-safe:animate-step-in">{children}</div>}
    </div>
  );
}

const textoRepetido = (p: Proveedor) => `Ese NIT ya es de «${p.nombre}»${p.archivado ? ' (archivado)' : ''}.`;

function NitRepetido({ p, texto, onUsar }: { p: Proveedor; texto: string; onUsar?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 rounded-tile bg-gold-soft px-3 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold">
      <Copy size={16} className="flex-none" aria-hidden />
      <span className="min-w-0 flex-1">{textoRepetido(p)} Verifique que no sea un duplicado.</span>
      {onUsar && (
        <button type="button" onClick={onUsar} className="min-h-11 rounded-tile bg-surface px-3 text-sm font-semibold text-dark ring-1 ring-gold hover:ring-dark lg:h-9 lg:min-h-0">{texto}</button>
      )}
    </div>
  );
}

export function HojaProveedor({ proveedor, nombreInicial = '', enviando, onGuardar, onListo, onCerrar, existentes = [], onUsarExistente, textoUsar = 'Usar ese', usaArchivados = false }: HojaProveedorProps) {
  const [datos, setDatos] = useState<FormaProveedorDatos>(proveedor ? aForma(proveedor) : { ...FORMA_PROVEEDOR_VACIA, nombre: nombreInicial });
  const [errores, setErrores] = useState<ErroresProveedor>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [mas, setMas] = useState(proveedor !== null);
  const campo = (k: Exclude<keyof FormaProveedorDatos, 'documento' | 'pedido'>) => ({
    value: datos[k], error: errores[k],
    onChange: (e: { target: { value: string } }) => setDatos((d) => ({ ...d, [k]: e.target.value })),
  });
  const repetido = nitRepetido(existentes, datos.nit, proveedor?.id ?? null);
  const usar = repetido && onUsarExistente && (usaArchivados || !repetido.archivado) ? () => onUsarExistente(repetido) : undefined;
  // Un error en lo plegado se tiene que ver.
  const mostrar = (e: ErroresProveedor) => { setErrores(e); if (e.nit || e.diasCredito || e.pedido) setMas(true); };
  const guardar = async () => {
    if (repetido) return mostrar({ nit: textoRepetido(repetido) });
    const r = await onGuardar(datos);
    if (r.ok) return onListo(r.proveedor);
    mostrar(r.errores);
    setGeneral(r.general ?? null);
  };
  return (
    <Hoja lateral titulo={proveedor ? 'Editar proveedor' : 'Nuevo proveedor'} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Input label="Nombre del proveedor" placeholder="Ej. Distribuidora La Fe" autoFocus {...campo('nombre')} />
      <div className="grid grid-cols-2 items-start gap-3">
        <Input label="Vendedor" placeholder="Quien lo atiende" {...campo('contacto')} />
        <Input label="Teléfono" inputMode="tel" placeholder="5555 5555" {...campo('telefono')} />
      </div>
      <MasDatos abierto={mas} onAlternar={() => setMas((v) => !v)}>
        <div className="grid grid-cols-2 items-start gap-3">
          <Input label="NIT" placeholder="CF" hint="Sin guion" {...campo('nit')} />
          <Input label="Días de crédito" inputMode="numeric" hint="0 = de contado" {...campo('diasCredito')} />
        </div>
        {repetido && <NitRepetido p={repetido} texto={textoUsar} onUsar={usar} />}
        <QueDa valor={datos.documento} onCambiar={(documento) => setDatos((d) => ({ ...d, documento }))} />
        <CamposPedido valor={datos.pedido} error={errores.pedido} onCambiar={(pedido) => setDatos((d) => ({ ...d, pedido }))} />
      </MasDatos>
      <FormAlert message={general} />
      <Button type="submit" size="lg" fullWidth className="md:mt-auto" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar proveedor'}</Button>
    </Hoja>
  );
}
