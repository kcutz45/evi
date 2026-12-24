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
      <Titulo titulo={titulo ?? 'Seleccioná el proveedor'} ayuda={ayuda ?? 'Elegí el proveedor de la entrega o creá uno nuevo. Después se registra su factura o recibo.'} />
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <div className="min-w-0 flex-1 sm:min-w-[14rem]">
          <Input icon={<Search size={18} aria-hidden />} placeholder="Buscá por nombre o NIT" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar proveedor" />
        </div>
        {puedeCrear && (
          <button type="button" onClick={() => setCreando(true)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-tile bg-surface px-4 text-sm font-semibold text-dark ring-1 ring-fuerte/25 transition-colors hover:bg-track sm:w-auto">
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

function ayudaUbicacion(u: Ubicacion, variasVendibles: boolean): string {
  if (!u.vendible) return 'Solo almacenamiento: para vender en mostrador se traslada luego.';
  if (variasVendibles && /bodega/i.test(u.nombre)) return 'Bodega con despacho habilitado: almacena volumen y permite vender.';
  if (variasVendibles) return 'Punto de venta principal: disponible para vender de inmediato en caja.';
  return 'Disponible para vender de inmediato en caja.';
}

export function PasoDondeRecepcion({ forma, ubicaciones }: { forma: FormaRecepcion; ubicaciones: Ubicacion[] }) {
  const variasVendibles = ubicaciones.filter((u) => u.vendible).length > 1;
  return (
    <div>
      <Titulo titulo="¿Dónde la guardás?" ayuda="Aquí se suma la existencia. Si luego necesitás moverla a otra área, hacé un traslado." />
      <div role="radiogroup" aria-label="Ubicación" className={GRUPO}>
        {ubicaciones.map((u) => (
          <TarjetaOpcion key={u.id} Icon={u.vendible ? Store : Warehouse} titulo={u.nombre}
            ayuda={ayudaUbicacion(u, variasVendibles)}
            elegida={forma.ubicacionId === u.id} onElegir={() => forma.elegirUbicacion(u.id)} />
        ))}
      </div>
    </div>
  );
}
