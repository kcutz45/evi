/**
 * PantallaFormato.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir cómo se escriben los nombres y cómo es el código interno
 *            de los productos, con el resultado a la vista.
 *
 * POR QUÉ EXISTE: Prueba con cliente (27-dic-2026): cada persona escribía
 *            distinto. Se elige una vez y la base lo aplica en todo registro.
 *
 * DEPENDE DE: hooks/useFormatoDatos.ts (vía props), lib/formatoDatos.ts
 * USADO EN:   app/(erp)/productos/formato/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CaseSensitive, Check, Hash } from 'lucide-react';
import { useState } from 'react';
import { SeccionErp } from '@/components/erp/SeccionErp';
import { Button } from '@/components/ui/Button';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { codigoDe, DIGITOS_CODIGO, FORMAS_NOMBRE, limpiarPrefijo, MAX_CIFRAS_INICIO, TEXTO_FORMA, type CambioFormato, type FormaNombre, type FormatoDatos } from '@/lib/formatoDatos';

const TARJETA = 'rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line sm:p-5';

function ElegirNombres({ valor, onElegir }: { valor: FormaNombre; onElegir: (f: FormaNombre) => void }) {
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className="sr-only">Cómo se escriben los nombres</legend>
      {FORMAS_NOMBRE.map((f) => {
        const activo = f === valor;
        return (
          <label key={f} className={cn('flex min-h-16 cursor-pointer items-center gap-3 rounded-tile px-4 py-3 ring-1 transition-colors focus-within:ring-2 focus-within:ring-primary',
            activo ? 'bg-primary-soft ring-primary/50' : 'bg-surface ring-line hover:bg-light')}>
            <input type="radio" name="forma-nombre" value={f} checked={activo} onChange={() => onElegir(f)} className="sr-only" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-dark">{TEXTO_FORMA[f].titulo}</span>
              <span className="block text-sm text-muted">{TEXTO_FORMA[f].ejemplo}</span>
            </span>
            {activo && <Check size={18} className="flex-none text-primary dark:text-dark" aria-hidden />}
          </label>
        );
      })}
    </fieldset>
  );
}

interface ElegirCodigoProps {
  c: CambioFormato;
  inicio: string;
  onInicio: (texto: string) => void;
  onCambiar: (parte: Partial<CambioFormato>) => void;
}

function ElegirCodigo({ c, inicio, onInicio, onCambiar }: ElegirCodigoProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label="Letras al inicio (opcional)" placeholder="Solo números" autoComplete="off" value={c.prefijo}
          onChange={(e) => onCambiar({ prefijo: limpiarPrefijo(e.target.value) })} />
        <CampoSelect label="Cantidad de dígitos" value={String(c.digitos)} onChange={(v) => onCambiar({ digitos: Number(v) })}
          opciones={DIGITOS_CODIGO.map((d) => ({ valor: String(d), texto: String(d) }))} />
        <Input label="Siguiente número" inputMode="numeric" autoComplete="off" value={inicio} error={Number(inicio) > 0 ? undefined : 'Desde 1.'}
          onChange={(e) => onInicio(e.target.value.replace(/\D/g, '').slice(0, MAX_CIFRAS_INICIO))} />
      </div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-tile bg-primary-soft px-4 py-3 text-sm text-muted" aria-live="polite">
        Próximo código <span className="font-mono text-lg font-semibold text-dark">{Number(inicio) > 0 ? codigoDe(c.prefijo, c.digitos, Number(inicio)) : '—'}</span>
      </p>
    </div>
  );
}

interface PantallaFormatoProps {
  formato: FormatoDatos;
  guardando: boolean;
  error: string | null;
  onGuardar: (c: CambioFormato) => void;
}

export function PantallaFormato({ formato, guardando, error, onGuardar }: PantallaFormatoProps) {
  const [c, setC] = useState<CambioFormato>({ nombres: formato.nombres ?? 'titulo', prefijo: formato.prefijo, digitos: formato.digitos, desde: null });
  const [inicio, setInicio] = useState(String(formato.numero));
  // Solo se manda si se cambió: así no se regresa la cuenta si alguien creó productos mientras tanto.
  const mismoInicio = Number(inicio) === formato.numero;
  const cambiar = (parte: Partial<CambioFormato>) => setC((antes) => ({ ...antes, ...parte }));
  const igual = c.nombres === formato.nombres && c.prefijo === formato.prefijo && c.digitos === formato.digitos && mismoInicio;
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); onGuardar({ ...c, desde: mismoInicio ? null : Number(inicio) }); }}>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <SeccionErp Icon={CaseSensitive} titulo="Nombres" ayuda="Productos, variantes, marcas, categorías, clientes y proveedores." className={TARJETA}>
          <ElegirNombres valor={c.nombres} onElegir={(nombres) => cambiar({ nombres })} />
        </SeccionErp>
        <SeccionErp Icon={Hash} titulo="Código interno del producto" ayuda="Se asigna solo al crear un producto y salta los que ya existen." className={TARJETA}>
          <ElegirCodigo c={c} inicio={inicio} onInicio={setInicio} onCambiar={cambiar} />
        </SeccionErp>
      </div>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-4 py-3 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">Se aplica a los registros nuevos. Los existentes no cambian.</p>
        <Button type="submit" disabled={guardando || igual || !(Number(inicio) > 0)}>{guardando ? 'Guardando…' : 'Guardar formato'}</Button>
      </div>
    </form>
  );
}
