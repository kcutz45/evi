/**
 * EscenaPortada.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El dibujo completo del recorrido, en el orden en que se
 *            tapan las piezas.
 *
 * POR QUÉ EXISTE: Un solo SVG para los cuatro pasos: por eso un objeto
 *            se convierte en el siguiente sin cortes.
 *
 * DEPENDE DE: components/landing/escena/*
 * USADO EN:   components/landing/Recorrido.tsx
 * ---------------------------------------------------------------
 */

import { CajaDetras, CajaFrente, EtiquetasCaja } from './CajaAbierta';
import { ParticulasEscena, SombraEscena } from './DetallesEscena';
import { PRODUCTOS, type NombreProducto } from './Mercaderia';
import { PiezaMovil } from './PiezaMovil';
import { TableroGanancia } from './TableroGanancia';
import { TerminalYTicket } from './TerminalYTicket';

const NOMBRES = Object.keys(PRODUCTOS) as NombreProducto[];

export function EscenaPortada({ className }: { className?: string }) {
  return (
    <svg viewBox="60 0 680 800" aria-hidden className={className}>
      <SombraEscena />
      <ParticulasEscena />
      <CajaDetras />
      {NOMBRES.map((nombre) => {
        const Producto = PRODUCTOS[nombre];
        return <PiezaMovil key={nombre} nombre={nombre}><Producto /></PiezaMovil>;
      })}
      <CajaFrente />
      <EtiquetasCaja />
      <TerminalYTicket />
      <TableroGanancia />
    </svg>
  );
}
