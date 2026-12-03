/**
 * NombreEnLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campo para escribir un nombre en el mismo lugar donde se
 *            ve (renombrar, agregar una subcategoría) con Guardar y
 *            Cancelar. Enter guarda; Escape cancela.
 *
 * POR QUÉ EXISTE: Categorías y listas renombran sin abrir otra
 *            pantalla. Se cierra solo si guardar salió bien.
 *
 * USADO EN:   components/erp/categorias/*
 * ---------------------------------------------------------------
 */
'use client';

import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';

interface NombreEnLineaProps {
  inicial?: string;
  etiqueta: string;
  placeholder?: string;
  enviando: boolean;
  onGuardar: (nombre: string) => Promise<boolean>;
  onCerrar: () => void;
}

const BOTON = 'grid h-12 w-12 flex-none place-items-center rounded-tile text-muted hover:bg-light hover:text-dark disabled:opacity-40';

export function NombreEnLinea({ inicial = '', etiqueta, placeholder, enviando, onGuardar, onCerrar }: NombreEnLineaProps) {
  const [nombre, setNombre] = useState(inicial);
  const [error, setError] = useState<string | undefined>();
  const guardar = async () => {
    if (!nombre.trim()) return setError('Escribí un nombre.');
    if (await onGuardar(nombre.trim())) onCerrar();
  };
  return (
    <form className="flex flex-1 items-start gap-1" onSubmit={(e) => { e.preventDefault(); void guardar(); }}
      onKeyDown={(e) => { if (e.key === 'Escape') onCerrar(); }}>
      <div className="min-w-0 flex-1">
        <Input aria-label={etiqueta} placeholder={placeholder} value={nombre} maxLength={60} error={error} autoFocus
          onChange={(e) => setNombre(e.target.value)} />
      </div>
      <button type="submit" disabled={enviando} aria-label="Guardar" className={BOTON}><Check size={18} aria-hidden /></button>
      <button type="button" onClick={onCerrar} aria-label="Cancelar" className={BOTON}><X size={18} aria-hidden /></button>
    </form>
  );
}
