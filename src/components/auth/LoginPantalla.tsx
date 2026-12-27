/**
 * LoginPantalla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La pantalla /login. En un dispositivo conocido va directo a
 *            su nombre y el PIN (o a elegir cuenta si hay varias); en
 *            uno nuevo, teléfono y PIN, o correo y contraseña.
 *
 * POR QUÉ EXISTE: La página es de servidor; saber quién ya entró en este
 *            dispositivo y cambiar de forma necesita el navegador.
 *
 * DEPENDE DE: hooks/useCuentasDispositivo.ts, LoginForm, LoginPersonalForm,
 *             EntrarConPin, ElegirCuenta
 * USADO EN:   app/(auth)/login/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCuentasDispositivo } from '@/hooks/useCuentasDispositivo';
import { cn } from '@/lib/cn';
import { correoDe, usaPin, type CuentaDispositivo } from '@/lib/cuentasDispositivo';
import { navegarConRecarga, RUTA_REGISTRO } from '@/lib/routes';
import { AuthHeading } from './AuthHeading';
import { ElegirCuenta } from './ElegirCuenta';
import { EntradaExitosa } from './EntradaExitosa';
import { EntrarConContrasena } from './EntrarConContrasena';
import { EntrarConPin } from './EntrarConPin';
import { LoginForm } from './LoginForm';
import { LoginPersonalForm } from './LoginPersonalForm';
import type { AlEntrar } from './MarcoCuenta';
import { RevisarCorreo } from './RevisarCorreo';

type Forma = 'telefono' | 'correo';
const FORMAS: { id: Forma; texto: string }[] = [{ id: 'telefono', texto: 'Teléfono y PIN' }, { id: 'correo', texto: 'Correo electrónico' }];

function CrearCuenta() {
  return (
    <p className="text-center text-sm text-muted">
      ¿Es nuevo en EVI?{' '}
      <Link href={RUTA_REGISTRO} className="font-semibold text-primary dark:text-dark">Registrar mi empresa</Link>
    </p>
  );
}

function CuentaNueva({ hayConocidas, onVolver, onEntro }: { hayConocidas: boolean; onVolver: () => void; onEntro: AlEntrar }) {
  const [forma, setForma] = useState<Forma>('telefono');
  const [sinConfirmar, setSinConfirmar] = useState<string | null>(null);
  if (sinConfirmar) return <RevisarCorreo correo={sinConfirmar} recienEnviado={false} onVolver={() => setSinConfirmar(null)} />;
  return (
    <div className="flex flex-col gap-5">
      <AuthHeading title="Bienvenido a EVI" subtitle="Ingrese sus datos para acceder al sistema." />
      <div role="group" aria-label="Forma de acceso" className="flex gap-1 rounded-full bg-track p-1">
        {FORMAS.map((f) => (
          <button key={f.id} type="button" aria-pressed={forma === f.id} onClick={() => setForma(f.id)}
            className={cn('min-h-11 flex-1 rounded-full px-3 text-sm font-semibold transition-colors', forma === f.id ? 'bg-surface text-dark shadow-card' : 'text-muted hover:text-dark')}>
            {f.texto}
          </button>
        ))}
      </div>
      <div key={forma} className="motion-safe:animate-sube">{forma === 'telefono' ? <LoginPersonalForm onEntro={onEntro} /> : <LoginForm onEntro={onEntro} onSinConfirmar={setSinConfirmar} />}</div>
      <CrearCuenta />
      {hayConocidas && (
        <button type="button" onClick={onVolver} className="min-h-11 text-sm font-semibold text-muted hover:text-dark">Ver cuentas de este dispositivo</button>
      )}
    </div>
  );
}

type MemoriaCuentas = Pick<ReturnType<typeof useCuentasDispositivo>, 'cuentas' | 'olvidar'>;

function Formulario({ cuentas, olvidar, onEntro }: MemoriaCuentas & { onEntro: AlEntrar }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const [otra, setOtra] = useState(false);
  if (otra || cuentas.length === 0) return <CuentaNueva hayConocidas={cuentas.length > 0} onVolver={() => setOtra(false)} onEntro={onEntro} />;

  const cuenta = cuentas.find((c) => correoDe(c) === elegida) ?? (cuentas.length === 1 ? cuentas[0] : undefined);
  if (!cuenta) return <ElegirCuenta cuentas={cuentas} onElegir={(c) => setElegida(correoDe(c))} onOtra={() => setOtra(true)} />;
  const varias = cuentas.length > 1;
  const Entrar = usaPin(cuenta) ? EntrarConPin : EntrarConContrasena;
  return (
    <Entrar key={correoDe(cuenta)} cuenta={cuenta} onEntro={onEntro}
      onOtra={() => (varias ? setElegida(null) : setOtra(true))} onOlvidar={() => { olvidar(cuenta); setElegida(null); }} />
  );
}

export function LoginPantalla() {
  const { cuentas, listo, recordar, olvidar } = useCuentasDispositivo();
  const [entro, setEntro] = useState<CuentaDispositivo | null>(null);
  // Un instante, mientras se lee la memoria del dispositivo: se guarda el espacio sin parpadeo.
  if (!listo) return <div className="min-h-[26rem]" aria-busy="true" />;
  const alEntrar: AlEntrar = (cuenta, destino) => {
    recordar(cuenta);
    setEntro(cuenta);
    navegarConRecarga(destino);
  };
  return (
    <>
      <Formulario cuentas={cuentas} olvidar={olvidar} onEntro={alEntrar} />
      {entro && <EntradaExitosa nombre={entro.nombre} />}
    </>
  );
}
