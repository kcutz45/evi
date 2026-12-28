/**
 * EstadoCliente.tsx
 *
 * PROPÓSITO:  La situación del cliente: al día, con saldo, vencido o
 *             bloqueado.
 * POR QUÉ EXISTE: Se entiende sin leer las cifras; la lista y la ficha dicen lo mismo.
 * DEPENDE DE: ficha/EstadoPunto.tsx
 * USADO EN:   TarjetaCliente.tsx, ficha/PerfilCliente.tsx
 */
import { EstadoPunto } from '../ficha/EstadoPunto';

export function EstadoCliente({ debe, vencido, bloqueado }: { debe: number; vencido: number; bloqueado: boolean }) {
  if (vencido > 0) return <EstadoPunto texto="Saldo vencido" punto="bg-gold-ink" atender />;
  if (bloqueado) return <EstadoPunto texto="Crédito bloqueado" punto="bg-gold-ink" atender />;
  if (debe > 0) return <EstadoPunto texto="Con saldo pendiente" punto="bg-primary" />;
  return <EstadoPunto texto="Al día" punto="bg-mint-dark" />;
}
