/**
 * Ayuda.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón pequeño «¿Qué significa?» que muestra u oculta una
 *            explicación en texto suave.
 *
 * POR QUÉ EXISTE: Quien no entiende una opción la consulta ahí mismo, y
 *            quien ya la conoce no ve texto de más (dueño, 27-dic-2026).
 *            Usa <details>: funciona con teclado sin código propio.
 *
 * DEPENDE DE: —
 * USADO EN:   components/erp/productos/PasoQueEs.tsx, PasoPresentaciones.tsx, PasoPrecios.tsx
 * ---------------------------------------------------------------
 */
import { CircleHelp } from 'lucide-react';

export interface Explicacion { titulo: string; texto: string }

export function Ayuda({ puntos, texto = '¿Qué significa?' }: { puntos: Explicacion[]; texto?: string }) {
  return (
    <details className="group">
      <summary className="inline-flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full px-3 text-sm font-medium text-primary ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group-open:bg-primary-soft dark:text-dark lg:min-h-9 [&::-webkit-details-marker]:hidden">
        <CircleHelp size={16} aria-hidden /> {texto}
      </summary>
      <dl className="mt-2.5 flex flex-col gap-2.5 rounded-tile bg-light p-3.5 text-sm text-muted motion-safe:animate-pop">
        {puntos.map((p) => (
          <div key={p.titulo}>
            <dt className="font-medium text-dark">{p.titulo}</dt>
            <dd>{p.texto}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
