/**
 * CamposFarmacia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Datos sanitarios de un medicamento: principio activo,
 *            concentración, forma, laboratorio, registro sanitario y si
 *            se vende con receta.
 *
 * POR QUÉ EXISTE: Solo aparecen cuando el tipo es "Medicamento"; con el
 *            principio activo el vendedor encuentra el genérico.
 *
 * USADO EN:   components/erp/productos/PasoQueEs.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Pill } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { FormaProducto } from '@/lib/productoSchema';
import { SeccionErp } from '../SeccionErp';
import type { PasoQueEsProps } from './PasoQueEs';

type CampoFarmacia = 'principioActivo' | 'concentracion' | 'forma' | 'laboratorio' | 'registro';

interface CamposFarmaciaProps {
  forma: FormaProducto;
  onCambiar: PasoQueEsProps['onCambiar'];
  onMarcar: PasoQueEsProps['onMarcar'];
}

const CAMPOS: { campo: CampoFarmacia; label: string; placeholder: string }[] = [
  { campo: 'principioActivo', label: 'Principio activo', placeholder: 'Paracetamol' },
  { campo: 'concentracion', label: 'Concentración', placeholder: '500 mg' },
  { campo: 'forma', label: 'Forma', placeholder: 'Tableta, jarabe, crema…' },
  { campo: 'laboratorio', label: 'Laboratorio', placeholder: 'Bonin' },
  { campo: 'registro', label: 'Registro sanitario', placeholder: 'PF-12345' },
];

export function CamposFarmacia({ forma, onCambiar, onMarcar }: CamposFarmaciaProps) {
  return (
    <SeccionErp Icon={Pill} tono="mint" titulo="Datos sanitarios" ayuda="Los medicamentos siempre llevan lote y vencimiento.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CAMPOS.map(({ campo, label, placeholder }) => (
          <Input key={campo} label={`${label} (opcional)`} placeholder={placeholder} value={forma[campo]}
            onChange={(e) => onCambiar(campo, e.target.value)} />
        ))}
      </div>
      <label className="flex items-center gap-3 text-sm font-medium">
        <input type="checkbox" checked={forma.receta} onChange={(e) => onMarcar('receta', e.target.checked)} className="h-5 w-5 accent-fuerte" />
        Se vende solo con receta
      </label>
    </SeccionErp>
  );
}
