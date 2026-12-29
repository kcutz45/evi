/**
 * HojaFaltantes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Faltantes de la entrega»: qué falta, qué hizo el proveedor y el motivo.
 *
 * POR QUÉ EXISTE: Un faltante no siempre es pérdida: puede bajar la deuda, quedar a favor o
 *            volver en dinero (dueño, 28-dic-2026).
 *
 * DEPENDE DE: hooks/useFaltantes.ts, OpcionesFaltante.tsx, ListoFaltante.tsx, comprar/FilaCarrito.tsx
 * USADO EN:   app/(erp)/compras/en-camino/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useResolverFaltante, type FormaFaltantes } from '@/hooks/useFaltantes';
import { MOTIVO_MAXIMO } from '@/lib/constants';
import { faltaEnCantidad, type LineaFaltante } from '@/lib/faltantes';
import type { Producto } from '@/types/catalogo';
import type { Rubro } from '@/types/erp';
import type { Pedido } from '@/types/pedidos';
import { CantidadCompra } from '../comprar/FilaCarrito';
import { ListoFaltante } from './ListoFaltante';
import { OpcionesFaltante } from './OpcionesFaltante';

function Fila({ l, onCantidad }: { l: LineaFaltante; onCantidad: (v: string) => void }) {
  const falta = faltaEnCantidad(l);
  return (
    <li className="flex items-center justify-between gap-3 px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="break-words text-sm font-semibold text-dark">{l.nombre}{l.linea.bonificacion && <span className="font-medium text-mint-dark"> · Bonificación</span>}</p>
        <p className={falta ? 'text-xs font-semibold text-gold-ink' : 'text-xs text-muted'}>{falta ?? `Faltan ${l.falta.toLocaleString('es-GT')} ${l.presentacion}`}</p>
      </div>
      <CantidadCompra nombre={`${l.nombre} que no llegó`} valor={l.cantidad} minimo={0} onCantidad={onCantidad} />
    </li>
  );
}

function Formulario({ f, rubro }: { f: FormaFaltantes; rubro: Rubro }) {
  return (
    <>
      <section aria-labelledby="faltan-productos" className="flex flex-col gap-2">
        <h3 id="faltan-productos" className="text-sm font-semibold text-dark">Cantidad faltante</h3>
        <ul className="divide-y divide-line rounded-tile ring-1 ring-line">
          {f.lineas.map((l) => <Fila key={l.linea.id} l={l} onCantidad={(v) => f.cambiarCantidad(l.linea.id, v)} />)}
        </ul>
      </section>
      <OpcionesFaltante f={f} rubro={rubro} />
      {f.datos.como !== 'despues' && <Input label="Motivo" value={f.datos.motivo} maxLength={MOTIVO_MAXIMO} placeholder="Ej. El camión no lo traía"
        onChange={(e) => f.cambiar({ motivo: e.target.value })} />}
    </>
  );
}

interface HojaFaltantesProps {
  companyId: string;
  // Ordena las respuestas: cada rubro acostumbra una distinta.
  rubro: Rubro;
  pedido: Pedido;
  porVariante: Map<string, Producto>;
  onGuardado: () => void;
  onCerrar: () => void;
}

export function HojaFaltantes({ companyId, rubro, pedido, porVariante, onGuardado, onCerrar }: HojaFaltantesProps) {
  const f = useResolverFaltante(companyId, pedido, porVariante);
  const [intento, setIntento] = useState(false);
  const subtitulo = `${pedido.numero} · ${pedido.proveedor}`;
  const cerrar = () => { if (f.enviando) return; if (f.listo) onGuardado(); onCerrar(); };
  if (f.listo) {
    return <Hoja titulo="Faltante registrado" subtitulo={subtitulo} onCerrar={cerrar}><ListoFaltante como={f.datos.como} resuelto={f.listo.resuelto} onCerrar={cerrar} /></Hoja>;
  }
  const enviar = () => {
    // Lo entregan después: no hay nada que guardar.
    if (f.datos.como === 'despues') return cerrar();
    setIntento(true);
    if (!f.falta && !f.enviando) void f.guardar();
  };
  const aviso = f.error ?? (intento ? f.falta : null);
  return (
    <Hoja titulo="Faltantes de la entrega" subtitulo={subtitulo} tamano="medio" onCerrar={cerrar} onEnviar={enviar}>
      <Formulario f={f} rubro={rubro} />
      {aviso && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">{aviso}</p>}
      <Button type="submit" disabled={f.enviando}>{f.enviando ? 'Guardando…' : f.datos.como === 'despues' ? 'Dejar en Por recibir' : 'Registrar'}</Button>
    </Hoja>
  );
}
