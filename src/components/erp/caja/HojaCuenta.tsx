/**
 * HojaCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja para agregar una cuenta de dinero: de banco (banco,
 *            últimos 4 números) o efectivo aparte (caja chica), con el
 *            saldo que ya tiene hoy.
 *
 * POR QUÉ EXISTE: Sin la cuenta del banco, los pagos por transferencia o
 *            cheque no tienen de dónde salir. El nombre se arma solo con
 *            el banco si no se escribe. Solo pinta; guardar lo hace
 *            hooks/useCuentasDinero.ts.
 *
 * DEPENDE DE: lib/cuentasDinero.ts
 * USADO EN:   components/erp/caja/ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { CUENTA_VACIA, erroresCuenta, nombreSugerido, TEXTO_TIPO_CUENTA, type ErroresCuenta } from '@/lib/cuentasDinero';
import type { DatosCuenta, TipoCuentaNueva } from '@/types/facturas';
import { Segmentado } from '../Segmentado';

interface HojaCuentaProps {
  enviando: boolean;
  onGuardar: (d: DatosCuenta) => Promise<boolean>;
  onCerrar: () => void;
}

const TIPOS = (Object.keys(TEXTO_TIPO_CUENTA) as TipoCuentaNueva[]).map((t) => ({ valor: t, texto: TEXTO_TIPO_CUENTA[t].nombre }));

export function HojaCuenta({ enviando, onGuardar, onCerrar }: HojaCuentaProps) {
  const [d, setD] = useState<DatosCuenta>(CUENTA_VACIA);
  const [errores, setErrores] = useState<ErroresCuenta>({});
  const cambiar = (c: Partial<DatosCuenta>) => setD((v) => ({ ...v, ...c }));
  const banco = d.tipo === 'banco';
  const guardar = async () => {
    const e = erroresCuenta(d);
    setErrores(e);
    if (Object.keys(e).length === 0 && await onGuardar(d)) onCerrar();
  };
  return (
    <Hoja titulo="Agregar cuenta" subtitulo={TEXTO_TIPO_CUENTA[d.tipo].ayuda} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Segmentado etiqueta="Tipo de cuenta" valor={d.tipo} onCambiar={(tipo) => cambiar({ tipo })} opciones={TIPOS} />
      {banco && (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
          <Input label="Banco" placeholder="Banrural, Industrial, BAM…" value={d.banco} onChange={(e) => cambiar({ banco: e.target.value })} autoComplete="off" autoFocus />
          <Input label="Últimos 4 números" inputMode="numeric" maxLength={4} value={d.ultimos4} error={errores.ultimos4}
            onChange={(e) => cambiar({ ultimos4: e.target.value.replace(/\D/g, '') })} autoComplete="off" />
        </div>
      )}
      <Input label={banco ? 'Nombre (opcional)' : 'Nombre'} placeholder={banco ? nombreSugerido({ ...d, nombre: '' }) || 'Se arma con el banco' : 'Caja chica'}
        value={d.nombre} error={errores.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} autoComplete="off" autoFocus={!banco} />
      <Input label="¿Cuánto tiene hoy? (opcional)" inputMode="decimal" placeholder="0.00" value={d.saldoInicial} error={errores.saldoInicial}
        onChange={(e) => cambiar({ saldoInicial: e.target.value })} autoComplete="off" />
      <p className="text-xs font-semibold text-muted">El saldo de hoy entra como dinero que ya tenía el negocio; de aquí en adelante, EVI le suma y le resta lo que pagás o cobrás con esta cuenta.</p>
      <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar cuenta'}</Button>
    </Hoja>
  );
}
