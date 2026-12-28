/**
 * tokens.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Única fuente de verdad de los colores de EVI.
 *
 * POR QUÉ EXISTE: La regla anti-spaghetti #2 prohíbe escribir colores
 *            como '#2E86C1' en los componentes. Tailwind lee estos
 *            valores (tailwind.config.ts) y las gráficas de Recharts,
 *            que necesitan el color como texto, también los importan
 *            de aquí. Así un cambio de marca se hace en UN archivo.
 *
 * MODO OSCURO: los colores que cambian entre claro y oscuro (fondo,
 *            superficies, texto, líneas, tonos suaves) son variables
 *            CSS definidas en styles/globals.css (:root y .dark). Los
 *            de marca (azul, pizarra, verde y rojo) son fijos en ambos modos.
 *
 * DEPENDE DE: styles/globals.css (variables --c-*).
 * USADO EN:   tailwind.config.ts, lib/report.ts, app/layout.tsx
 * ---------------------------------------------------------------
 */

// Color que cambia con el tema: Tailwind le agrega la opacidad (bg-surface/70).
const tema = (variable: string) => `rgb(var(--c-${variable}) / <alpha-value>)`;

// Colores de marca en hex: iguales en claro y oscuro.
// Tonos cálidos de las escenas de la portada (nombre heredado de la gatita, que ya no se muestra).
export const gata = {
  pelo: '#A1886B',
  peloClaro: '#C6AF92',
  peloSombra: '#6F5A45',
  raya: '#352B25',
  blanco: '#FFFBF5',
  crema: '#E6D8C7',
  rosa: '#EBA79C',
  ojo: '#B4BC7A',
  ojoSombra: '#6C7A48',
} as const;

export const marca = {
  // Paleta del dueño (28-dic-2026), con sus códigos exactos: «Retro TV Glow» (referencia 22:
  // azul, pizarra, gris claro y rojo) y los verdes de la referencia 21 como apoyo. Los nombres
  // vienen de paletas anteriores: `gold` es hoy el rojo de atención y `mint`, el verde claro.
  primary: '#2E86C1',
  primaryDark: '#34495E',
  primaryDeep: '#34495E',
  cielo: '#2E86C1',
  cieloMedio: '#7FB3B8',
  cieloClaro: '#A9D3EF',
  cieloPalido: '#E1EFF8',
  mint: '#7FB3B8',
  mintInk: '#0F1720',
  gold: '#E74C3C',
  petroleo: '#2E6F73',
  noche: '#0F1720',
  mutedFaint: '#8496A5',
  // ERP (docs/ERP_APP.md): barra lateral siempre oscura.
  carbon: '#0F1720',
  carbonSoft: '#233140',
} as const;

export const colors = {
  primary: { DEFAULT: marca.primary, dark: marca.primaryDark, deep: marca.primaryDeep, soft: tema('primary-soft') },
  mint: { DEFAULT: marca.mint, dark: tema('mint-dark'), ink: marca.mintInk, soft: tema('mint-soft') },
  gold: { DEFAULT: marca.gold, dark: tema('gold-dark'), ink: tema('gold-ink'), soft: tema('gold-soft') },
  // Calendario del Dashboard: cobros (pizarra) y vencimientos (rojo suave).
  lila: { soft: tema('lila-soft'), ink: tema('lila-ink') },
  coral: { soft: tema('coral-soft'), ink: tema('coral-ink') },
  // Gráficas y acentos.
  cielo: { DEFAULT: marca.cielo, medio: marca.cieloMedio, claro: marca.cieloClaro, palido: marca.cieloPalido },
  // Verde de apoyo: tarjetas de banco y gráficas.
  petroleo: marca.petroleo,
  // Texto principal ("tinta"): pizarra muy oscuro en claro, gris claro en oscuro.
  dark: tema('ink'),
  // Fondo de la app.
  light: tema('fondo'),
  // Tarjetas, hojas y campos (antes bg-white).
  surface: tema('superficie'),
  // Siempre oscuro, en ambos modos (pantalla de la calculadora).
  noche: marca.noche,
  // Botones principales y lo elegido: el azul de la paleta.
  fuerte: { DEFAULT: tema('fuerte'), soft: tema('fuerte-soft'), ink: tema('fuerte-ink') },
  // Barra del ERP: negro azulado, igual en claro y oscuro.
  carbon: { DEFAULT: marca.carbon, soft: marca.carbonSoft },
  muted: { DEFAULT: tema('muted'), soft: tema('muted-soft'), faint: tema('muted-faint') },
  line: tema('line'),
  track: tema('track'),
  gata: {
    pelo: gata.pelo, 'pelo-claro': gata.peloClaro, 'pelo-sombra': gata.peloSombra, raya: gata.raya,
    blanco: gata.blanco, crema: gata.crema, rosa: gata.rosa,
  },
  closed: { DEFAULT: tema('closed'), ink: tema('closed-ink'), badge: tema('closed-badge') },
} as const;

// Paleta categórica para la dona del reporte mensual. El orden importa:
// la categoría con más gasto siempre toma el primer color (la marca).
export const chartPalette = [
  marca.cielo,
  marca.mint,
  marca.gold,
  marca.primaryDeep,
  marca.petroleo,
  marca.mutedFaint,
] as const;
