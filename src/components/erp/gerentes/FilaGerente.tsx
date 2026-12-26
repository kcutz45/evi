/**
 * FilaGerente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un gerente: quién es, cuándo entró por última vez, y
 *            cambiarle el PIN o suspenderlo (con «¿Seguro?»).
 *
 * POR QUÉ EXISTE: Suspender corta el acceso al instante; no puede pasar
 *            por un toque sin querer. Nada se borra: se reactiva igual.
 *
 * DEPENDE DE: lib/gerentes.ts, lib/personal.ts
 * USADO EN:   components/erp/gerentes/PantallaGerentes.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { textoUltimaEntrada, type Gerente } from '@/lib/gerentes';
import { telefonoLegible } from '@/lib/personal';

interface FilaGerenteProps {
  gerente: Gerente;
  enviando: boolean;
  onPin: () => void;
  onAcceso: (activo: boolean) => void;
}

const ACCION = 'min-h-11 rounded-tile px-3 text-sm font-medium text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-50 lg:min-h-9';

export function FilaGerente({ gerente: g, enviando, onPin, onAcceso }: FilaGerenteProps) {
  const [seguro, setSeguro] = useState(false);
  const contacto = g.telefono ? telefonoLegible(g.telefono) : g.correo ?? '';
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1 basis-56">
        <p className={cn('break-words font-semibold', !g.activo && 'text-muted')}>
          {g.nombre || contacto}
          {!g.activo && <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">Suspendido</span>}
        </p>
        <p className="break-words text-sm text-muted">{contacto} · {textoUltimaEntrada(g.ultimaEntrada)}</p>
      </div>
      {seguro ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">¿Suspender? Pierde el acceso ya.</span>
          <button type="button" disabled={enviando} onClick={() => { setSeguro(false); onAcceso(false); }} className={cn(ACCION, 'bg-gold text-carbon hover:bg-gold/85')}>Sí, suspender</button>
          <button type="button" autoFocus onClick={() => setSeguro(false)} className={ACCION}>No</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {g.personal && g.activo && <button type="button" onClick={onPin} className={ACCION}>Cambiar PIN</button>}
          <button type="button" disabled={enviando} onClick={() => (g.activo ? setSeguro(true) : onAcceso(true))} className={ACCION}>{g.activo ? 'Suspender' : 'Reactivar'}</button>
        </div>
      )}
    </li>
  );
}
