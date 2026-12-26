/**
 * CancelarConAviso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El botón «Cancelar» de un asistente: si ya se anotó algo,
 *            antes de salir pregunta «¿Salir sin guardar?» con «Seguir
 *            aquí» y «Sí, salir».
 *
 * POR QUÉ EXISTE: Prueba de errores con Codex: con el camión esperando,
 *            un toque en Cancelar a medio pedido o recepción borraba todo
 *            sin preguntar. El aviso del navegador (useAvisoAlSalir) solo
 *            cubre cerrar o recargar la pestaña.
 *
 * USADO EN:   components/erp/compras/pedidos/AsistentePedido.tsx,
 *             components/erp/compras/recepcion/AsistenteRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface CancelarConAvisoProps {
  href: string;
  // Hay algo anotado que se perdería.
  sucio: boolean;
}

const BOTON = 'inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold ring-1 lg:h-10 lg:min-h-0';

export function CancelarConAviso({ href, sucio }: CancelarConAvisoProps) {
  const router = useRouter();
  const [preguntando, setPreguntando] = useState(false);
  const salir = () => router.push(href);
  if (!preguntando) {
    return (
      <button type="button" onClick={() => (sucio ? setPreguntando(true) : salir())} className={`${BOTON} text-muted ring-line hover:text-dark`}>
        <X size={16} aria-hidden /> Cancelar
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-label="¿Salir sin guardar?" className="flex flex-wrap items-center justify-end gap-2 rounded-tile bg-gold-soft p-2 ring-1 ring-gold">
      <span className="px-1 text-sm font-semibold text-gold-ink">¿Salir sin guardar? Se perderán los datos ingresados.</span>
      <button type="button" autoFocus onClick={() => setPreguntando(false)} className={`${BOTON} bg-surface text-dark ring-line hover:ring-dark`}>Seguir aquí</button>
      <button type="button" onClick={salir} className={`${BOTON} bg-dark text-surface ring-dark hover:opacity-90`}>Sí, salir</button>
    </div>
  );
}
