/**
 * HojaUbicacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Fijar dónde queda el negocio y a cuántos metros cuenta como
 *            estar en él.
 *
 * POR QUÉ EXISTE: Con eso se comprueba la entrada y la salida. Se toma de donde
 *            está el Dueño en ese momento: no hay que buscarlo en un mapa.
 *
 * DEPENDE DE: lib/ubicacion.ts, lib/jornadas.ts
 * USADO EN:   ./VentanasSueldos.tsx, ../configuracion/PantallaConfiguracion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { RADIO_INICIAL, RADIOS } from '@/lib/jornadas';
import { pedirUbicacion } from '@/lib/ubicacion';
import type { Ubicacion } from '@/types/jornada';
import { AvisoCampo } from '../gastos/CamposGasto';
import { Segmentado } from '../Segmentado';

// Con menos precisión (una computadora sin GPS) el punto puede quedar en otra cuadra.
const PRECISION_BUENA_M = 100;

interface HojaUbicacionProps {
  // Metros ya guardados; null si nunca se fijó.
  actual: number | null;
  enviando: boolean;
  error: string | null;
  onGuardar: (u: Ubicacion, radio: number) => Promise<boolean>;
  onCambio: () => void;
  onCerrar: () => void;
}

export function HojaUbicacion({ actual, enviando, error, onGuardar, onCambio, onCerrar }: HojaUbicacionProps) {
  const [u, setU] = useState<Ubicacion | null>(null);
  const [radio, setRadio] = useState(String(actual ?? RADIO_INICIAL));
  const [buscando, setBuscando] = useState(false);
  const [falta, setFalta] = useState<string | null>(null);
  const buscar = async () => {
    onCambio();
    setFalta(null);
    setBuscando(true);
    const donde = await pedirUbicacion();
    setBuscando(false);
    setU(donde);
    if (!donde) setFalta('No fue posible obtener la ubicación. Permítala en el navegador e intente de nuevo.');
  };
  const guardar = async () => {
    if (!u) { setFalta('Primero use su ubicación actual.'); return; }
    if (!enviando && await onGuardar(u, Number(radio))) onCerrar();
  };
  return (
    <Hoja lateral titulo="Ubicación del negocio" subtitulo={actual ? `Fijada, a ${actual} m a la redonda` : 'Sin fijar'} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <p className="text-sm text-muted">Hágalo desde el teléfono, estando en el negocio.</p>
      <Button variant="soft" disabled={buscando} icon={<MapPin size={16} aria-hidden />} onClick={() => void buscar()}>{buscando ? 'Buscando…' : 'Usar mi ubicación actual'}</Button>
      {u && u.accuracy <= PRECISION_BUENA_M && <p role="status" className="text-sm font-medium text-dark">Ubicación lista, con {u.accuracy} m de margen.</p>}
      {u && u.accuracy > PRECISION_BUENA_M && <AvisoCampo texto={`El margen es de ${u.accuracy} m. Intente desde un teléfono, cerca de una puerta o ventana.`} />}
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-dark">Metros a la redonda</h3>
        <Segmentado etiqueta="Metros a la redonda" valor={radio} opciones={RADIOS.map((r) => ({ valor: String(r), texto: `${r} m` }))} onCambiar={setRadio} />
      </section>
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </Hoja>
  );
}
