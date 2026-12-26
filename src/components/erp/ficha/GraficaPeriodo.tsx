/**
 * GraficaPeriodo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barras de lo vendido por día o por mes entre dos fechas.
 *
 * POR QUÉ EXISTE: La misma gráfica sirve al producto y al cliente.
 *
 * DEPENDE DE:GraficaBarras, lib/historialProducto.ts
 * USADO EN:  EstadisticasFicha.tsx (producto), ComprasCliente.tsx
 * ---------------------------------------------------------------
 */
import { fechaConAnio } from '@/lib/dates';
import { serieVentas } from '@/lib/historialProducto';
import { GraficaBarras } from '../GraficaBarras';
import { TARJETA_FICHA } from '../productos/ficha/estilosFicha';

interface GraficaPeriodoProps {
  // «Ventas» o «Compras».
  que: string;
  dias: { fecha: string; total: number }[];
  desde: string;
  hasta: string;
}

export function GraficaPeriodo({ que, dias, desde, hasta }: GraficaPeriodoProps) {
  const serie = serieVentas(dias, desde, hasta);
  const por = serie.por === 'mes' ? 'mes' : 'día';
  return (
    <section className={TARJETA_FICHA} aria-label={`${que} en el tiempo`}>
      <h2 className="font-semibold">{que} por {por}</h2>
      <GraficaBarras valores={serie.valores} franjas={serie.valores.length} alto="alto" inicio={fechaConAnio(desde)} fin={fechaConAnio(hasta)}
        descripcion={`${que} por ${por} del ${fechaConAnio(desde)} al ${fechaConAnio(hasta)}`} />
    </section>
  );
}
