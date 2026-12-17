/**
 * atajosErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista pura de atajos reales de teclado del ERP para
 *            mostrar en HojaAtajos, agrupados por zona.
 *
 * POR QUÉ EXISTE: Idea 11 de Alegra (docs/ERP_PROGRESO.md §8.2) y
 *            punto 59 de docs/ANTIGRAVITY_TAREAS.md: el sistema ya
 *            tiene atajos rápidos en Vender, Caja y el marco global,
 *            pero sin guía visible cuesta descubrirlos.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/HojaAtajos.tsx, components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */

import { RUTA_POR_PAGAR, RUTA_VENDER } from './routes';

export interface AtajoTeclado {
  teclas: readonly string[];
  que: string;
}

export interface GrupoAtajos {
  grupo: string;
  /** Pantalla donde valen: si el rol no entra ahí, el grupo no se muestra. */
  ruta?: string;
  atajos: readonly AtajoTeclado[];
}

export const ATAJOS_ERP: readonly GrupoAtajos[] = [
  {
    grupo: 'En todo el ERP',
    atajos: [
      { teclas: ['Ctrl', 'K'], que: 'Abrir el buscador global desde cualquier pantalla' },
      { teclas: ['?'], que: 'Ver esta lista de atajos (también Ctrl + /)' },
      { teclas: ['Esc'], que: 'Cerrar la hoja o el menú abierto' },
      { teclas: ['Tab'], que: 'Moverte al siguiente control (Shift + Tab retrocede)' },
      { teclas: ['←', '→'], que: 'Cambiar entre pestañas o segmentos' },
      { teclas: ['↑', '↓'], que: 'Recorrer opciones en buscadores y listas' },
      { teclas: ['Enter'], que: 'Abrir lo elegido o confirmar el paso' },
    ],
  },
  {
    grupo: 'Punto de venta (/vender)',
    ruta: RUTA_VENDER,
    atajos: [
      { teclas: ['F2'], que: 'Ir directo al buscador de productos' },
      { teclas: ['F6'], que: 'Abrir o cerrar la lista de promos y combos' },
      { teclas: ['F7'], que: 'Ampliar el resumen del pedido' },
      { teclas: ['F8'], que: 'Elegir o registrar al cliente por NIT' },
      { teclas: ['↑', '↓'], que: 'Moverte entre los clientes encontrados (Enter elige)' },
      { teclas: ['F9'], que: 'Abrir la ventana para cobrar' },
      { teclas: ['↓', 'Tab'], que: 'Bajar del buscador al primer resultado' },
      { teclas: ['Esc'], que: 'Limpiar el texto del buscador' },
    ],
  },
  {
    grupo: 'Producto y sabores (en /vender)',
    ruta: RUTA_VENDER,
    atajos: [
      { teclas: ['1–9'], que: 'Elegir rápido la presentación' },
      { teclas: ['←', '→'], que: 'Cambiar de presentación' },
      { teclas: ['Enter'], que: 'Pasar de la presentación a la cantidad (o a los sabores)' },
      { teclas: ['Enter'], que: 'Agregar al ticket desde la cantidad' },
      { teclas: ['↑', '↓'], que: 'Sumar o restar en un sabor' },
    ],
  },
  {
    grupo: 'Cuentas por pagar (/compras/por-pagar)',
    ruta: RUTA_POR_PAGAR,
    atajos: [
      { teclas: ['↑', '↓'], que: 'Moverte entre proveedores de la tabla' },
      { teclas: ['Enter'], que: 'Abrir la cuenta del proveedor elegido' },
      { teclas: ['P'], que: 'Abrir «Pagar» para el proveedor con el foco' },
    ],
  },
];

// Un cajero no ve los atajos de «Por pagar»: misma regla que el menú (useAccesoErp).
export function atajosPara(puedeEntrar: (href: string) => boolean): readonly GrupoAtajos[] {
  return ATAJOS_ERP.filter((g) => !g.ruta || puedeEntrar(g.ruta));
}
