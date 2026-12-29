/**
 * HojaNumero.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para anotar después la serie y el número de una
 *            factura o recibo que se registró sin número.
 *
 * POR QUÉ EXISTE: Copiar la serie y el número largo de la FEL atrasa al
 *            registrar; se hace con calma cuando se tiene el papel. Solo
 *            pinta; guardar lo hace hooks/useFacturas.ts.
 *
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Factura } from '@/types/facturas';

interface HojaNumeroProps {
  factura: Factura;
  enviando: boolean;
  onGuardar: (serie: string, numero: string) => Promise<boolean>;
  onCerrar: () => void;
}

export function HojaNumero({ factura, enviando, onGuardar, onCerrar }: HojaNumeroProps) {
  const [serie, setSerie] = useState('');
  const [numero, setNumero] = useState('');
  const [falta, setFalta] = useState<string | null>(null);
  const esFactura = factura.tipo === 'factura';
  const guardar = async () => {
    if (!numero.trim()) { setFalta('Ingrese el número.'); return; }
    if (await onGuardar(serie, numero)) onCerrar();
  };
  return (
    <Hoja titulo="Registrar el número" subtitulo={`${factura.proveedor} · ${formatCurrency(factura.total)}`} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      {esFactura && <Input label="Serie (opcional)" value={serie} onChange={(e) => setSerie(e.target.value.toUpperCase())} autoComplete="off" />}
      <Input label={esFactura ? 'Número de factura' : 'Número de recibo (si son varios: 101, 102)'} value={numero}
        onChange={(e) => setNumero(e.target.value)} error={falta ?? undefined} autoComplete="off" autoFocus />
      <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar número'}</Button>
    </Hoja>
  );
}
