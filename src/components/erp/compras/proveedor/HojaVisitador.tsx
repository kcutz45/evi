/**
 * HojaVisitador.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Panel para agregar, editar o quitar un visitador.
 *
 * POR QUÉ EXISTE: Solo el nombre es obligatorio; lo demás se completa cuando se sepa.
 *
 * DEPENDE DE: ui/Hoja, compras/CamposPedido (SelectorDias), lib/visitadores.ts
 * USADO EN:   compras/proveedor/Visitadores.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { FormAlert } from '@/components/auth/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import type { ResultadoVisitador } from '@/hooks/useVisitadores';
import { aFormaVisitador, FORMA_VISITADOR_VACIA, type ErroresVisitador } from '@/lib/visitadores';
import type { FormaVisitador, Visitador } from '@/types/visitadores';
import { SelectorDias } from '../CamposPedido';

interface HojaVisitadorProps {
  // null = visitador nuevo.
  visitador: Visitador | null;
  enviando: boolean;
  onGuardar: (f: FormaVisitador) => Promise<ResultadoVisitador>;
  onQuitar?: () => Promise<ResultadoVisitador>;
  onCerrar: () => void;
}

export function HojaVisitador({ visitador, enviando, onGuardar, onQuitar, onCerrar }: HojaVisitadorProps) {
  const [forma, setForma] = useState<FormaVisitador>(visitador ? aFormaVisitador(visitador) : FORMA_VISITADOR_VACIA);
  const [errores, setErrores] = useState<ErroresVisitador>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const campo = (k: 'nombre' | 'telefono' | 'linea') => ({
    value: forma[k], error: errores[k],
    onChange: (e: { target: { value: string } }) => setForma((f) => ({ ...f, [k]: e.target.value })),
  });
  const terminar = (r: ResultadoVisitador) => {
    if (r.ok) return onCerrar();
    setErrores(r.errores);
    setGeneral(r.general ?? null);
  };
  return (
    <Hoja lateral titulo={visitador ? 'Editar visitador' : 'Nuevo visitador'} onCerrar={onCerrar} onEnviar={() => void onGuardar(forma).then(terminar)}>
      <Input label="Nombre" placeholder="Ej. Ana Pérez" autoFocus {...campo('nombre')} />
      <div className="grid grid-cols-2 items-start gap-3">
        <Input label="Teléfono" inputMode="tel" placeholder="5555 5555" {...campo('telefono')} />
        <Input label="Línea que ofrece" placeholder="Ej. Lácteos" {...campo('linea')} />
      </div>
      <SelectorDias dias={forma.dias} pregunta="Días de visita" onCambiar={(dias) => setForma((f) => ({ ...f, dias }))} />
      <FormAlert message={general} />
      <div className="flex flex-col gap-2 md:mt-auto">
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar visitador'}</Button>
        {onQuitar && (
          <Button variant="soft" size="lg" fullWidth disabled={enviando} onClick={() => (confirmar ? void onQuitar().then(terminar) : setConfirmar(true))}>
            {confirmar ? 'Confirmar: quitar visitador' : 'Quitar visitador'}
          </Button>
        )}
      </div>
    </Hoja>
  );
}
