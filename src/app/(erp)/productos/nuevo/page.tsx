/**
 * page.tsx (/productos/nuevo)
 * ---------------------------------------------------------------
 * PROPÓSITO: Asistente "Nuevo producto" de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos (catálogo y precios) y
 *            las unidades con el asistente, que solo pinta. Al crear,
 *            vuelve a /productos?nuevo=<id> para resaltarlo.
 *
 * USADO EN:   ruta /productos/nuevo (RUTA_PRODUCTO_NUEVO)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { AvisoFormato } from '@/components/erp/formato/AvisoFormato';
import { AsistenteProducto } from '@/components/erp/productos/AsistenteProducto';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { baseDe, type BaseProducto } from '@/hooks/useFormaProducto';
import { useFormatoDatos } from '@/hooks/useFormatoDatos';
import { useNuevoProducto } from '@/hooks/useNuevoProducto';
import { useGuiaInicio } from '@/hooks/useGuiaInicio';
import { useSugerenciasProducto } from '@/hooks/useSugerenciasProducto';
import { useUnidades } from '@/hooks/useUnidades';
import { useVistaPreviaProducto } from '@/hooks/useVistaPreviaProducto';
import { EDITAN_CATALOGO } from '@/lib/constants';
import { RUTA_GUIA, RUTA_PRODUCTOS } from '@/lib/routes';
import type { Empresa } from '@/types/erp';


interface AsistenteProps {
  empresa: Empresa;
  conPrecios: boolean;
  base?: BaseProducto;
  onOtro: (base: BaseProducto, nombre: string) => void;
}

function Asistente({ empresa, conPrecios, base, onOtro }: AsistenteProps) {
  const router = useRouter();
  const asistente = useNuevoProducto(empresa.id, conPrecios, base);
  const unidades = useUnidades();
  // Si las categorías fallan, se crea igual sin categoría.
  const categorias = useCategorias(empresa.id);
  // También se crea sin conocer el próximo código: lo asigna la base.
  const { formato } = useFormatoDatos(empresa.id);
  const vista = useVistaPreviaProducto(empresa.id, formato, asistente.forma);
  const { cambiar, sugerencias } = useSugerenciasProducto(empresa.rubro, categorias, asistente);
  // El primer producto real: sin avisos que distraigan, y al terminar sigue la guía.
  const { pasos } = useGuiaInicio(conPrecios ? empresa.id : null);
  const primero = pasos?.find((p) => p.id === 'productos')?.hecho === false;
  if (unidades.isLoading) return <EstadoErp tipo="cargando" />;
  if (unidades.error) return <EstadoErp tipo="error" titulo="No fue posible cargar las unidades" mensaje={unidades.error} />;
  return (
    <>
      {conPrecios && !primero && <AvisoFormato formato={formato} />}
      <AsistenteProducto asistente={{ ...asistente, cambiar }} unidades={unidades.data} categorias={categorias.data} sugeridas={sugerencias} vista={vista} conPrecios={conPrecios}
        onCreado={(id) => router.push(primero ? RUTA_GUIA : `${RUTA_PRODUCTOS}?nuevo=${id}`)}
        onCreadoYOtro={() => onOtro(baseDe(asistente.forma, asistente.filas), asistente.forma.nombre.trim())} />
    </>
  );
}

// Cada producto es una vuelta nueva del asistente (key): estado limpio y clave de intento nueva,
// así el siguiente no se confunde con el que se acaba de guardar.
function CargaDeProductos({ empresa, conPrecios }: { empresa: Empresa; conPrecios: boolean }) {
  const [vuelta, setVuelta] = useState(0);
  const [base, setBase] = useState<BaseProducto>();
  const [aviso, setAviso] = useState<string | null>(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  const otro = (b: BaseProducto, nombre: string) => {
    setBase(b);
    setVuelta((v) => v + 1);
    setAviso(`«${nombre}» quedó creado. Continúe con el siguiente.`);
  };
  return (
    <>
      <Asistente key={vuelta} empresa={empresa} conPrecios={conPrecios} base={base} onOtro={otro} />
      <AvisoErp texto={aviso} onCerrar={cerrarAviso} />
    </>
  );
}

export default function NuevoProductoPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const puedeCatalogo = esDueno || activa.roles.some((r) => EDITAN_CATALOGO.includes(r));
  if (!puedeCatalogo) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no crea productos" mensaje="Solicite al Gerente o al Bodeguero que lo agregue." />;
  }
  // key: si cambia la empresa activa, el asistente empieza de cero.
  return <CargaDeProductos key={activa.id} empresa={activa} conPrecios={esDueno || activa.roles.some((r) => r === 'gerente' || r === 'permiso:precios.editar')} />;
}
