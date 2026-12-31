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
import { RADIO_MAXIMO } from '@/lib/jornadas';
import { pedirUbicacion, type FallaUbicacion } from '@/lib/ubicacion';
import type { Ubicacion } from '@/types/jornada';
import { AvisoCampo } from '../gastos/CamposGasto';
import { AyudaUbicacion } from './AyudaUbicacion';
import { RuletaMetros } from './RuletaMetros';

// Con menos precisión el punto puede quedar en el local de al lado o en otra cuadra.
const PRECISION_PARA_FIJAR_M = 30;

interface HojaUbicacionProps {
  // Metros ya guardados; null si nunca se fijó.
  actual: number | null;
  enviando: boolean;
  error: string | null;
  // Sin ubicación nueva cambia solo los metros.
  onGuardar: (u: Ubicacion | null, radio: number) => Promise<boolean>;
  onCambio: () => void;
  onCerrar: () => void;
}

export function HojaUbicacion({ actual, enviando, error, onGuardar, onCambio, onCerrar }: HojaUbicacionProps) {
  const [u, setU] = useState<Ubicacion | null>(null);
  const [radio, setRadio] = useState(Math.min(actual ?? RADIO_MAXIMO, RADIO_MAXIMO));
  const [buscando, setBuscando] = useState(false);
  const [falta, setFalta] = useState<string | null>(null);
  const [falla, setFalla] = useState<FallaUbicacion | null>(null);
  const buscar = async () => {
    onCambio();
    setFalta(null);
    setFalla(null);
    setBuscando(true);
    const lectura = await pedirUbicacion();
    setBuscando(false);
    setU(lectura.u);
    setFalla(lectura.falla);
  };
  const guardar = async () => {
    if (!u && actual === null) { setFalta('Primero use su ubicación actual.'); return; }
    if (!enviando && !buscando && await onGuardar(u, radio)) onCerrar();
  };
  return (
    <Hoja lateral titulo="Ubicación del negocio" subtitulo={actual ? `Fijada, a ${actual} m a la redonda` : 'Sin fijar'} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <p className="text-sm text-muted">Hágalo desde el teléfono, estando en el negocio. La ubicación se pide solo en este momento.</p>
      <Button variant="soft" disabled={buscando} icon={<MapPin size={16} aria-hidden />} onClick={() => void buscar()}>{buscando ? 'Buscando…' : 'Usar mi ubicación actual'}</Button>
      {falla && <AyudaUbicacion falla={falla} />}
      {u && u.accuracy <= PRECISION_PARA_FIJAR_M && <p role="status" className="text-sm font-medium text-dark">Ubicación lista, con {u.accuracy} m de margen.</p>}
      {u && u.accuracy > PRECISION_PARA_FIJAR_M && <AvisoCampo texto={`El margen es de ${u.accuracy} m. Intente desde un teléfono, cerca de una puerta o ventana.`} />}
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-dark">Metros a la redonda</h3>
        <RuletaMetros valor={radio} onCambiar={setRadio} />
        <p className="text-xs text-muted">Con muy pocos metros, un teléfono bajo techo puede marcar «Ubicación imprecisa».</p>
      </section>
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        <Button type="submit" size="lg" fullWidth disabled={enviando || buscando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </Hoja>
  );
}
