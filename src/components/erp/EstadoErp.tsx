/**
 * EstadoErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantallas de carga, error, "sin empresa asignada" y
 *            "módulo en construcción" del ERP.
 *
 * POR QUÉ EXISTE: Toda pantalla tiene estado de carga, vacío y error
 *            (AGENTS.md). Un solo componente los pinta igual en todo
 *            el ERP.
 *
 * USADO EN:   components/erp/MarcoErp.tsx, ModuloEnConstruccion.tsx y las
 *             pantallas de app/(erp) (error con «Reintentar»)
 * ---------------------------------------------------------------
 */
import { AlertTriangle, Hammer, Loader2, UserX, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type TipoEstado = 'cargando' | 'error' | 'sin-empresa' | 'construccion';

const BASE: Record<TipoEstado, { Icon: LucideIcon; titulo: string; texto: string }> = {
  cargando: { Icon: Loader2, titulo: 'Cargando…', texto: '' },
  error: {
    Icon: AlertTriangle,
    titulo: 'No fue posible cargar sus empresas',
    texto: 'Revise el internet. Si sigue igual, puede que la base del ERP todavía no esté instalada.',
  },
  'sin-empresa': {
    Icon: UserX,
    titulo: 'Todavía no tiene empresa asignada',
    texto: 'Solicite al Dueño que lo agregue a una empresa con su rol.',
  },
  construccion: { Icon: Hammer, titulo: 'En construcción', texto: '' },
};

interface EstadoErpProps {
  tipo: TipoEstado;
  titulo?: string;
  mensaje?: string;
  // Si la falla fue de red, volver a pedir los datos sin recargar toda la página.
  onReintentar?: () => void;
}

export function EstadoErp({ tipo, titulo, mensaje, onReintentar }: EstadoErpProps) {
  const { Icon, titulo: tituloBase, texto } = BASE[tipo];
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className="flex flex-col items-center gap-3 px-4 pt-20 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-card bg-surface text-muted ring-1 ring-line">
        <Icon size={30} strokeWidth={1.7} aria-hidden className={tipo === 'cargando' ? 'animate-spin' : undefined} />
      </div>
      <h2 className="text-lg font-semibold tracking-tight">{titulo ?? tituloBase}</h2>
      {(mensaje ?? texto) && <p className="max-w-md text-sm font-normal leading-relaxed text-muted">{mensaje ?? texto}</p>}
      {onReintentar && <Button type="button" variant="soft" onClick={onReintentar}>Reintentar</Button>}
    </div>
  );
}
