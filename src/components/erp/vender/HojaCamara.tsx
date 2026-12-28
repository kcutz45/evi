/**
 * HojaCamara.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón de cámara junto al buscador de Vender y la hoja donde se
 *            ve la cámara con el recuadro para apuntar al código.
 *
 * POR QUÉ EXISTE: Permite escanear con el teléfono, dentro de la misma
 *            aplicación. Lo leído sigue el mismo camino que la pistola.
 *
 * DEPENDE DE: hooks/useCamaraCodigos.ts, components/ui/Hoja.tsx
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Camera, CameraOff } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useCamaraCodigos } from '@/hooks/useCamaraCodigos';

interface CamaraProps { onCodigo: (codigo: string) => void }

function HojaCamara({ onCodigo, onCerrar }: CamaraProps & { onCerrar: () => void }) {
  const { video, error, lista, reintentar } = useCamaraCodigos(onCodigo);
  return (
    <Hoja titulo="Escanear código" subtitulo="Apunte la cámara al código de barras." onCerrar={onCerrar}>
      {error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-5 py-8 text-center text-sm font-medium text-gold-ink">
          <CameraOff size={26} aria-hidden /> {error}
          <Button variant="soft" onClick={reintentar}>Volver a intentar</Button>
        </div>
      ) : (
        <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-carbon">
          <video ref={video} muted playsInline aria-label="Imagen de la cámara" className="size-full object-cover" />
          <div aria-hidden className="absolute inset-x-[12%] inset-y-[30%] rounded-card ring-2 ring-white/90" />
          {!lista && <p role="status" className="absolute inset-0 grid place-items-center bg-carbon text-sm font-medium text-white">Abriendo la cámara…</p>}
        </div>
      )}
    </Hoja>
  );
}

export function EscanearCamara({ onCodigo }: CamaraProps) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} aria-label="Escanear con la cámara" title="Escanear con la cámara"
        className="grid h-[52px] w-[52px] flex-none place-items-center rounded-sheet bg-surface text-primary ring-1 ring-line transition-colors hover:bg-light dark:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:hidden">
        <Camera size={21} aria-hidden />
      </button>
      {abierta && <HojaCamara onCerrar={() => setAbierta(false)} onCodigo={(c) => { setAbierta(false); onCodigo(c); }} />}
    </>
  );
}
