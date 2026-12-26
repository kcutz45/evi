# AGENTS.md — EVI

Instrucciones para agentes de código (Codex y otros) que trabajan en este repositorio.
La fuente de verdad es `EVI_SPEC.md`; si algo aquí la contradice, manda el spec.
El flujo de equipo está en `CONTRIBUTING.md`.

## Qué es

EVI: app web de finanzas personales y presupuestos de eventos, para Guatemala.
Next.js 14 (App Router) · React 18 · TypeScript estricto · Tailwind · Supabase · Zustand · Zod · Recharts.
El código vive en `src/` (`app`, `components`, `hooks`, `services`, `lib`, `types`, `styles`).

## Seguridad (obligatorio)

- **Nunca leas, muestres ni copies `.env.local`** ni ningún `.env*` que no sea `.env.example`.
- Nunca escribas credenciales, llaves ni tokens en el código.
- No hagas `git commit`, `git push`, ni cambies de rama: deja los cambios sin confirmar para que se revisen.
- No instales dependencias nuevas ni toques `supabase/schema.sql` sin que se pida explícitamente.

## Arquitectura (EVI_SPEC §2.1)

Un componente visual **no** consulta la base de datos.
`services/` habla con Supabase → `hooks/` orquesta y expone `{ data, isLoading, error }` →
`lib/` tiene funciones puras → `components/` solo recibe props y pinta.

## Reglas anti-spaghetti (EVI_SPEC §2.2)

1. Sin credenciales en el código: todo secreto desde `process.env`.
2. Sin estilos inline (`style` está prohibido por ESLint). Solo clases de Tailwind; colores desde
   `src/styles/tokens.ts`, nunca un hex como `#6C3BF4` en un componente. Anchos dinámicos con SVG.
3. Ningún `.ts`/`.tsx` pasa de 200 líneas; al llegar a ~180, divide el archivo.
4. Ninguna función pasa de 40 líneas ni de 3 niveles de anidación.
5. Sin números mágicos: constantes en `lib/constants.ts`.
6. Sin `any`: usa `unknown` y valida con Zod.

## Estilo de código

- Nombres: componentes `PascalCase.tsx`, hooks `useAlgo.ts`, servicios/utilidades `camelCase.ts`.
- **Cabecera obligatoria** en todo archivo nuevo (PROPÓSITO, POR QUÉ EXISTE, DEPENDE DE, USADO EN),
  como en EVI_SPEC §2.4. Los comentarios explican el *por qué*, no la sintaxis.
- Reutiliza lo que ya existe en `components/ui` (Button, Card, Input, Hoja, MarcoHoja,
  PantallaPasoAPaso, CampoMonto…) y en `hooks/` antes de crear algo nuevo.

## Diseño y textos (EVI_SPEC §3, "Sistema visual")

- **Antes de cambiar una pantalla, lea `docs/REFERENCIAS_DISENO.md`**: qué referencia le toca y las reglas comunes.
- Marca: azul `primary` y celeste `primary-soft` / `cielo` (paleta «Cielo» del dueño, 26-dic-2026), menta `mint` (dinero/positivo), dorado `gold` (alertas suaves, nunca rojo
  agresivo). Tipografía Outfit. Bordes redondeados 16–20 px. Soporta modo oscuro.
- Móvil primero: celular (una columna, navegación abajo), tablet ≥ 768 px, PC ≥ 1024 px (barra lateral).
- Todo se puede usar con teclado en PC (`useTecladoFisico`, `useFocoConFlechas`, `useVentana`).
- Textos en **español formal, de usted** ("Ingrese", "PIN incorrecto. Intente nuevamente."): sin voseo, sin
  modismos y con el mínimo de texto explicativo (decisión del dueño, 24-dic-2026). Moneda siempre `Q1,250.00`.
- Toda pantalla tiene estado de carga, vacío y error.

## Antes de terminar

Corre y deja en verde:

```bash
npm run lint
npx tsc --noEmit
```

Resume al final qué archivos cambiaste y por qué.
