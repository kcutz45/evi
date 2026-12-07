/**
 * PasosInicioRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los dos primeros pasos de la recepción: quién trajo la
 *            mercadería (buscar, elegir o crear al proveedor) y dónde
 *            se guarda (tienda o bodega).
 *
 * POR QUÉ EXISTE: El camión no espera: si el proveedor no está, se crea
 *            ahí mismo con la hoja, sin salir ni perder lo anotado.
 *
 * USADO EN:   components/erp/compras/recepcion/AsistenteRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Search, Store, Truck, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import type { FormaRecepcion } from '@/hooks/useRecepcion';
import type { useProveedores } from '@/hooks/useProveedores';
import { sinTildes } from '@/lib/catalogo';
import { TEXTO_DOCUMENTO, textoCredito } from '@/lib/proveedores';
import type { Ubicacion } from '@/types/inventario';
import { TarjetaOpcion } from '../../inventario/movimiento/TarjetaOpcion';
import { HojaProveedor } from '../HojaProveedor';

const GRUPO = 'grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3';

// Título y ayuda de cada paso.
export function Titulo({ titulo, ayuda }: { titulo: string; ayuda: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-semibold tracking-tight">{titulo}</h2>
      <p className="text-sm font-normal text-muted">{ayuda}</p>
    </div>
  );
}

interface PasoProveedorProps {
  // También lo usa el pedido (AsistentePedido): solo hace falta elegir.
  forma: { proveedorId: string; elegirProveedor: (id: string) => void };
  proveedores: ReturnType<typeof useProveedores>;
  puedeCrear: boolean;
  titulo?: string;
  ayuda?: string;
}

export function PasoProveedor({ forma, proveedores, puedeCrear, titulo, ayuda }: PasoProveedorProps) {
  const [texto, setTexto] = useState('');
  const [creando, setCreando] = useState(false);
  const buscado = sinTildes(texto.trim());
  const lista = proveedores.data.filter((p) => !p.archivado && (!buscado || sinTildes(`${p.nombre} ${p.nit}`).includes(buscado)));
  return (
    <div>
      <Titulo titulo={titulo ?? '¿Quién la trajo?'} ayuda={ayuda ?? 'El proveedor que entrega. Después se registra su factura o recibo.'} />
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="min-w-[14rem] flex-1">
          <Input icon={<Search size={18} aria-hidden />} placeholder="Buscá por nombre o NIT" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar proveedor" />
        </div>
        {puedeCrear && (
          <button type="button" onClick={() => setCreando(true)} className="inline-flex h-12 items-center gap-2 rounded-tile bg-surface px-4 text-sm font-semibold ring-1 ring-line hover:ring-dark">
            <Plus size={18} aria-hidden /> Nuevo proveedor
          </button>
        )}
      </div>
      {lista.length === 0 ? (
        <p className="rounded-tile bg-light px-4 py-8 text-center text-sm font-medium text-muted">
          {proveedores.isLoading ? 'Cargando proveedores…' : proveedores.data.length === 0 ? 'Todavía no hay proveedores: creá el primero.' : 'Nada coincide con tu búsqueda.'}
        </p>
      ) : (
        <div role="radiogroup" aria-label="Proveedor" className={GRUPO}>
          {lista.map((p) => (
            <TarjetaOpcion key={p.id} Icon={Truck} titulo={p.nombre} ayuda={`NIT ${p.nit} · ${textoCredito(p.diasCredito)} · ${TEXTO_DOCUMENTO[p.documento].nombre}`}
              elegida={forma.proveedorId === p.id} onElegir={() => forma.elegirProveedor(p.id)} />
          ))}
        </div>
      )}
      {creando && (
        <HojaProveedor proveedor={null} enviando={proveedores.enviando} onGuardar={(d) => proveedores.guardar(null, d)}
          onListo={(p) => { forma.elegirProveedor(p.id); setCreando(false); }} onCerrar={() => setCreando(false)}
          existentes={proveedores.data} textoUsar="Elegir ese"
          onUsarExistente={(p) => { forma.elegirProveedor(p.id); setCreando(false); }} />
      )}
    </div>
  );
}

export function PasoDondeRecepcion({ forma, ubicaciones }: { forma: FormaRecepcion; ubicaciones: Ubicacion[] }) {
  return (
    <div>
      <Titulo titulo="¿Dónde la guardás?" ayuda="Ahí se suma la existencia. Si después la pasás a la tienda, hacé un traslado." />
      <div role="radiogroup" aria-label="Ubicación" className={GRUPO}>
        {ubicaciones.map((u) => (
          <TarjetaOpcion key={u.id} Icon={u.vendible ? Store : Warehouse} titulo={u.nombre}
            ayuda={u.vendible ? 'Se vende desde aquí.' : 'Solo se guarda; para venderlo se traslada.'}
            elegida={forma.ubicacionId === u.id} onElegir={() => forma.elegirUbicacion(u.id)} />
        ))}
      </div>
    </div>
  );
}
