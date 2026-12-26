/**
 * RegistrarEmpresa.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 2 del registro: nombre y giro de la empresa. Queda
 *            lista para trabajar y abre la guía de inicio.
 *
 * POR QUÉ EXISTE: Pedido del dueño (24-dic-2026): que el cliente se
 *            registre solo. Pide lo mínimo; el NIT se completa después.
 *            Quien fue invitado a una empresa ve aquí qué hacer.
 *
 * DEPENDE DE: types/erp.ts, components/ui (Button, Input)
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Footprints, Pill, ShoppingBasket, Store, Wheat, type LucideIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { NOMBRE_RUBRO, RUBROS, type Rubro } from '@/types/erp';

const ICONO: Record<Rubro, LucideIcon> = { abarroteria: ShoppingBasket, farmacia: Pill, granos: Wheat, calzado: Footprints, otro: Store };
const MIN_NOMBRE = 2;
const MAX_NOMBRE = 80;

interface RegistrarEmpresaProps {
  correo: string;
  onRegistrar: (nombre: string, rubro: Rubro) => Promise<void>;
  onSalir: () => void;
}

function ElegirGiro({ valor, onElegir }: { valor: Rubro | null; onElegir: (r: Rubro) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-medium text-dark">Giro del negocio</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {RUBROS.map((r) => {
          const Icon = ICONO[r];
          return (
            <label key={r} className={cn('flex min-h-20 cursor-pointer flex-col justify-between gap-2 rounded-tile p-3 ring-1 transition-colors focus-within:ring-2 focus-within:ring-primary',
              valor === r ? 'bg-primary-soft text-primary ring-primary dark:text-dark' : 'bg-surface text-dark ring-line hover:bg-track')}>
              <input type="radio" name="giro" value={r} checked={valor === r} onChange={() => onElegir(r)} className="sr-only" />
              <Icon size={20} strokeWidth={1.75} aria-hidden />
              <span className="text-sm font-medium">{NOMBRE_RUBRO[r]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function RegistrarEmpresa({ correo, onRegistrar, onSalir }: RegistrarEmpresaProps) {
  const [nombre, setNombre] = useState('');
  const [rubro, setRubro] = useState<Rubro | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    if (nombre.trim().length < MIN_NOMBRE) return setError('Ingrese el nombre de su empresa.');
    if (!rubro) return setError('Seleccione el giro del negocio.');
    setEnviando(true);
    setError(null);
    try {
      await onRegistrar(nombre.trim(), rubro);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible registrar la empresa. Intente nuevamente.');
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate className="mx-auto flex max-w-lg flex-col gap-5 rounded-sheet bg-surface p-5 shadow-card ring-1 ring-line sm:mt-8 sm:p-7">
      <header>
        <p className="text-xs font-medium text-muted">Paso 2 de 2</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Registre su empresa</h1>
      </header>
      <Input label="Nombre de la empresa" placeholder="Farmacia San José" autoComplete="organization" autoFocus maxLength={MAX_NOMBRE}
        value={nombre} onChange={(e) => { setNombre(e.target.value); setError(null); }} />
      <ElegirGiro valor={rubro} onElegir={(r) => { setRubro(r); setError(null); }} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Preparando su empresa…' : 'Crear empresa'}</Button>
      <p className="border-t border-line pt-4 text-xs leading-relaxed text-muted">
        ¿Trabaja en una empresa ya registrada? No cree una nueva: solicite al administrador que lo agregue con el correo <span className="break-all font-medium text-dark">{correo}</span>.{' '}
        <button type="button" onClick={onSalir} className="font-semibold text-primary dark:text-dark">Cerrar sesión</button>
      </p>
    </form>
  );
}
