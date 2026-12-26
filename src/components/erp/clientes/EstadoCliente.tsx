/**
 * EstadoCliente.tsx
 *
 * PROPÓSITO:  Pastilla con la situación del cliente: al día, con saldo, vencido o
 *             bloqueado.
 * POR QUÉ EXISTE: Se entiende sin leer las cifras; la lista y la ficha dicen lo mismo.
 * DEPENDE DE: components/ui/Badge.tsx
 * USADO EN:   TarjetaCliente.tsx, ficha/PerfilCliente.tsx
 */
import { Badge } from '@/components/ui/Badge';

export function EstadoCliente({ debe, vencido, bloqueado }: { debe: number; vencido: number; bloqueado: boolean }) {
  if (vencido > 0) return <Badge tone="gold">Saldo vencido</Badge>;
  if (bloqueado) return <Badge tone="gold">Crédito bloqueado</Badge>;
  if (debe > 0) return <Badge tone="primary">Con saldo pendiente</Badge>;
  return <Badge tone="mint">Al día</Badge>;
}
