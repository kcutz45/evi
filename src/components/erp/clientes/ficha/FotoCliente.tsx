/**
 * FotoCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La foto del cliente en su ficha; al tocarla se agrega, se
 *            cambia o se quita. También el campo de «Editar datos».
 *
 * POR QUÉ EXISTE: El dueño pidió (27-dic-2026) reconocer a sus clientes por su foto.
 *
 * DEPENDE DE: hooks/useFotosClientes.ts, ficha/Avatar.tsx, components/ui (Hoja, Button)
 * USADO EN:   clientes/ficha/PerfilCliente.tsx, clientes/HojaDatosCliente.tsx (CampoFoto)
 * ---------------------------------------------------------------
 */
'use client';

import { Camera, ImagePlus, Trash2, User } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import type { FotoDeCliente } from '@/hooks/useFotosClientes';
import { Avatar } from '../../ficha/Avatar';

const LADO_VISTA = 192;

function HojaFoto({ nombre, foto, onCerrar }: { nombre: string; foto: FotoDeCliente; onCerrar: () => void }) {
  const archivo = useRef<HTMLInputElement>(null);
  const elegir = async (f: File | undefined) => { if (f && await foto.poner(f)) onCerrar(); };
  const quitar = async () => { if (await foto.quitar()) onCerrar(); };
  return (
    <Hoja titulo="Foto del cliente" subtitulo={nombre} onCerrar={onCerrar}>
      <div className="flex justify-center">
        {foto.url
          ? <Image src={foto.url} alt={`Foto de ${nombre}`} width={LADO_VISTA} height={LADO_VISTA} className="size-48 rounded-sheet object-cover ring-1 ring-line" />
          : <span className="grid size-48 place-items-center rounded-sheet bg-primary-soft text-primary dark:text-dark"><User size={72} strokeWidth={1.25} aria-hidden /></span>}
      </div>
      <input ref={archivo} type="file" accept="image/*" className="hidden" aria-label="Elegir foto"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void elegir(f); }} />
      {foto.error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{foto.error}</p>}
      <div className="flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:justify-center">
        {foto.url && <Button type="button" variant="ghost" icon={<Trash2 size={16} aria-hidden />} disabled={foto.guardando} onClick={() => void quitar()}>Quitar foto</Button>}
        <Button type="button" variant="primary" icon={<ImagePlus size={16} aria-hidden />} disabled={foto.guardando} onClick={() => archivo.current?.click()}>
          {foto.guardando ? 'Guardando…' : foto.url ? 'Cambiar foto' : 'Agregar foto'}
        </Button>
      </div>
    </Hoja>
  );
}

export function FotoCliente({ nombre, foto }: { nombre: string; foto: FotoDeCliente }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} aria-label={foto.url ? 'Cambiar foto del cliente' : 'Agregar foto del cliente'}
        className="group relative flex-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <Avatar nombre={nombre} foto={foto.url} grande />
        {/* La cámara solo se asoma al pasar el cursor o con el teclado. */}
        <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Camera size={18} aria-hidden /></span>
      </button>
      {abierta && <HojaFoto nombre={nombre} foto={foto} onCerrar={() => { foto.limpiarError(); setAbierta(false); }} />}
    </>
  );
}

// Dentro de «Editar datos»: se guarda al elegirla.
export function CampoFoto({ nombre, foto }: { nombre: string; foto: FotoDeCliente }) {
  const archivo = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Avatar nombre={nombre} foto={foto.url} grande />
        <input ref={archivo} type="file" accept="image/*" className="hidden" aria-label="Elegir foto"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void foto.poner(f); }} />
        <Button variant="soft" icon={<Camera size={16} aria-hidden />} disabled={foto.guardando} onClick={() => archivo.current?.click()}>
          {foto.guardando ? 'Guardando…' : foto.url ? 'Cambiar foto' : 'Agregar foto'}
        </Button>
        {foto.url && <Button variant="ghost" disabled={foto.guardando} onClick={() => void foto.quitar()}>Quitar</Button>}
      </div>
      {foto.error && <p role="alert" className="text-sm font-medium text-gold-ink">{foto.error}</p>}
    </div>
  );
}
