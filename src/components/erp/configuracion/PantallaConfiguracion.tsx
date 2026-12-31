/**
 * PantallaConfiguracion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que se configura de un negocio, en una sola lista: sus datos,
 *            su ubicación, la impresora, el equipo y las bodegas.
 *
 * POR QUÉ EXISTE: Cada ajuste vivía dentro de su módulo y no se encontraba
 *            (dueño, 30-dic-2026).
 *
 * DEPENDE DE: hooks/useConfiguracion.ts, sueldos/HojaUbicacion.tsx,
 *             impresion/HojaImpresora.tsx
 * USADO EN:   app/(erp)/configuracion/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Building2, HandCoins, MapPin, Printer, Receipt, ShieldCheck, Type, UserCog, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useConfiguracion, type Configuracion } from '@/hooks/useConfiguracion';
import { configuraNegocio } from '@/lib/accesoErp';
import { RUTA_FORMATO_DATOS, RUTA_GASTOS, RUTA_GERENTES, RUTA_MIEMBROS, RUTA_SUELDOS, RUTA_UBICACIONES } from '@/lib/routes';
import type { Empresa } from '@/types/erp';
import { AvisoErp } from '../AvisoErp';
import { HojaImpresora } from '../impresion/HojaImpresora';
import { HojaUbicacion } from '../sueldos/HojaUbicacion';
import { FilaAjuste, GrupoAjustes } from './FilaAjuste';
import { HojaDatosNegocio } from './HojaDatosNegocio';

type Ventana = 'datos' | 'ubicacion' | 'impresora' | null;

const ADMINISTRACION = [
  { href: RUTA_GASTOS, Icon: Receipt, titulo: 'Gastos', detalle: 'Fijos, variables y otros' },
  { href: RUTA_SUELDOS, Icon: HandCoins, titulo: 'Sueldos', detalle: 'Empleados, días y pagos' },
];
const EQUIPO = [
  { href: RUTA_MIEMBROS, Icon: UserCog, titulo: 'Miembros y permisos', detalle: 'Quién ingresa y qué puede hacer' },
  { href: RUTA_GERENTES, Icon: ShieldCheck, titulo: 'Gerentes', detalle: 'Los gerentes de todas sus empresas' },
];
const OPERACION = [
  { href: RUTA_UBICACIONES, Icon: Warehouse, titulo: 'Bodegas y tiendas', detalle: 'Dónde guarda y dónde vende' },
  { href: RUTA_FORMATO_DATOS, Icon: Type, titulo: 'Formato de datos', detalle: 'Cómo se escriben nombres y códigos' },
];

function textoLugar(c: Configuracion): string {
  if (c.error) return 'No fue posible cargarla';
  if (c.isLoading) return 'Cargando…';
  return c.lugar === null ? 'Sin fijar' : `Fijada, a ${c.lugar} m a la redonda`;
}

function Enlaces({ titulo, lista }: { titulo: string; lista: typeof EQUIPO }) {
  const puede = useAccesoErp();
  const visibles = lista.filter((e) => puede(e.href));
  if (visibles.length === 0) return null;
  return <GrupoAjustes titulo={titulo}>{visibles.map((e) => <FilaAjuste key={e.href} {...e} />)}</GrupoAjustes>;
}

export function PantallaConfiguracion({ empresa, esDueno }: { empresa: Empresa; esDueno: boolean }) {
  const c = useConfiguracion(empresa.id, esDueno);
  const configura = configuraNegocio(esDueno, empresa.roles);
  const [abierta, setAbierta] = useState<Ventana>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const abrir = (v: Ventana) => { c.limpiar(); setAbierta(v); };
  const con = async (paso: Promise<boolean>, texto: string) => { const ok = await paso; if (ok) setAviso(texto); return ok; };
  const comun = { enviando: c.enviando, error: c.errorEnvio, onCerrar: () => setAbierta(null) };
  const ubicar = c.error ? c.recargar : () => abrir('ubicacion');
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-dark md:text-3xl">Configuración</h1>
        <p className="mt-0.5 break-words text-sm text-muted">{empresa.nombre}</p>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Enlaces titulo="Administración" lista={ADMINISTRACION} />
        <Enlaces titulo="Equipo" lista={EQUIPO} />
        {configura && <GrupoAjustes titulo="Negocio">
          {esDueno && <FilaAjuste Icon={Building2} titulo="Datos del negocio" detalle={`NIT ${empresa.nit}`} accion="Editar" onClick={() => abrir('datos')} />}
          {esDueno && <FilaAjuste Icon={MapPin} titulo="Ubicación" detalle={textoLugar(c)} alerta={!c.isLoading && c.lugar === null}
            accion={c.error ? 'Reintentar' : c.lugar === null ? 'Fijar' : 'Cambiar'} onClick={c.isLoading ? undefined : ubicar} />}
          <FilaAjuste Icon={Printer} titulo="Impresora de tickets" detalle="Papel y copias en este dispositivo" accion="Ajustar" onClick={() => abrir('impresora')} />
        </GrupoAjustes>}
        <Enlaces titulo="Operación" lista={OPERACION} />
      </div>
      {abierta === 'datos' && <HojaDatosNegocio {...comun} empresa={empresa} onGuardar={(d) => con(c.guardarDatos(d), 'Datos guardados.')} />}
      {abierta === 'ubicacion' && <HojaUbicacion {...comun} actual={c.lugar} onCambio={c.limpiar} onGuardar={(u, radio) => con(c.ubicar(u, radio), 'Ubicación guardada.')} />}
      {abierta === 'impresora' && <HojaImpresora onCerrar={() => setAbierta(null)} />}
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </div>
  );
}
