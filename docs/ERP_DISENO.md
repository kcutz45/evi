# Cómo se ve y se mueve el ERP

Referencias que eligió el dueño el 2 de diciembre de 2026: tres videos de apps de oficina,
**Transom** (registro de pacientes en 4 pasos), **Keel** (metas de ahorro) y **FleetFlow** (agentes
que piden permiso antes de actuar). No se copian: se toma *cómo trabajan* y se lleva a EVI.
Complementa [`ERP_APP.md`](ERP_APP.md) (fases) y el sistema visual de `EVI_SPEC §3`.

## Lo que se toma de cada video

### Transom: formularios largos sin miedo

- **Pasos con rieles:** a la izquierda, "Paso 2 de 4" con un anillo de avance y la lista de pasos
  (hecho ✓, actual resaltado, pendiente gris). A la derecha, un solo paso a la vez.
- **Secciones con icono:** cada bloque del formulario lleva un ícono en una pastilla de color suave,
  título y una línea que explica *para qué* se pide.
- **Ayuda debajo del campo:** el sistema calcula y lo dice en gris ("58 años", "precio por libra").
- **Avisos en el riel:** tarjetas pequeñas de color: verde "no hay duplicados", dorado "revisá esto".
- **Barra de acciones fija abajo:** "Atrás" en gris y la acción principal a la derecha, que dice
  *a dónde va* ("Seguir a precios"), más "Guardar borrador" y "Cancelar" arriba.
- **Confirmación verde con cifras:** al validar algo, una tarjeta verde con 2 o 3 mini-cifras y
  barras de avance.
- **Movimiento:** el paso nuevo entra deslizándose; mientras carga, esqueletos grises con la forma
  del contenido (nunca un spinner a pantalla completa).

### Keel: el dinero se entiende de un vistazo

- **Tarjetas de color suave** por cosa (menta, lila, celeste), con la cifra grande, "de Q5,000",
  barra de avance y una pastilla de estado: "Al día" (menta) o "Atrasado Q400" (dorado ⚠).
- **Tarjeta oscura de sugerencia:** "EVI sugiere…", con barras *Hoy* vs *Después de esto* y dos
  botones: hacerlo o "Ahora no".
- **Hoja de movimiento rápido:** De → A, monto, **chips de montos rápidos** (Q100, Q250, Q400,
  "todo lo que pase de Q2,000") y una línea que anticipa el efecto ("te quedan Q2,150").
- **Al confirmar:** el botón muestra un giro mientras guarda; después la cifra **cuenta hacia
  arriba**, la barra crece y la pastilla cambia de color. El usuario *ve* que pasó.
- **Línea de tiempo** con pasos ✓ / numerados para lo que viene.

### FleetFlow: pedir permiso antes de actuar

- **Franja oscura de resumen** arriba del panel: una frase ("1,412 acciones hoy, 3 esperan tu
  decisión") y 4 cifras.
- **Tarjetas por módulo** con cifra, mini-gráfica y la pastilla de estado ("Necesita revisión").
- **Control segmentado** (Observar · Recomendar · Borrador · Aprobar primero · Autónomo) con el
  resaltado que se desliza. En EVI: los **límites del Gerente y del Vendedor**.
- **Diálogo de consecuencias:** antes de algo grave, una lista de *qué va a pasar* con íconos, un
  campo de motivo y "Queda en la bitácora con tu nombre". El botón peligroso, con borde, no relleno.
- **Bitácora** en tabla: quién, qué, cuándo, estado en pastilla, filtros en chips arriba.
- **Avisos abajo:** pastilla oscura "✓ Listo" que se va sola (toast).
- **Diálogos que crecen** desde el centro con el fondo borroso y oscurecido.

## Regla de ancho: el contenido llena la pantalla

- El área de trabajo del ERP **siempre usa todo el ancho disponible**: nada de `max-w-*` + `mx-auto`
  en el marco ni en las pantallas, para que no queden franjas vacías a los lados en PC.
- El aire lo dan el padding del marco (`px-4`, `md:px-8`) y los `gap` de las rejillas, no márgenes.
- Si un bloque de texto queda demasiado largo para leer, se reparte en columnas
  (`grid lg:grid-cols-2/3`) en lugar de encogerlo al centro.

## Regla de edición: se abre para consultar

- Las pantallas de datos (ficha de producto, categorías, listas de precios, lista de productos) se abren
  **en modo consulta**: sin lápices, sin archivar, sin selects que guardan solos.
- El botón **Editar** (`components/erp/ModoEdicion.tsx`) muestra los controles y una franja dorada
  "Estás editando…" con **Terminar**. Al salir de la pantalla vuelve a consulta.
- Esto evita toques sin querer; quién puede editar lo decide la base (RLS y permisos de las RPC).

## Regla de color: "fuerte" en vez de negro

- Botón principal y opción elegida usan `bg-fuerte text-fuerte-ink` (`hover:bg-fuerte-soft`): negro en
  claro y casi blanco en oscuro. `carbon` queda solo para la barra lateral, que es oscura en ambos modos.
- Revisar cada pantalla nueva en claro y en oscuro antes de darla por terminada.

## Reglas de movimiento para EVI

| Qué | Cómo | Duración |
|---|---|---|
| Entrada de pantalla | Tarjetas suben 8 px y aparecen, **en cascada** (40 ms entre una y otra) | 280 ms |
| Paso siguiente | `step-in` (ya existe): entra desde la derecha | 280 ms |
| Diálogo / hoja | Fondo se oscurece y difumina; la tarjeta crece de 96 % a 100 % (`sheet-in` en celular) | 300 ms |
| Guardando | El botón principal muestra un giro y se deshabilita; nada más se bloquea | — |
| Cifra que cambia | Cuenta del valor viejo al nuevo | 600 ms |
| Barra de avance | Crece con `ease-out` | 600 ms |
| Éxito | Toast oscuro abajo con ✓ (`pop`), se va a los 3 s | — |
| Cargando | Esqueletos con la forma del contenido | — |

Todo respeta `prefers-reduced-motion`: sin movimiento, solo cambia el contenido.
Curva única: `cubic-bezier(0.22, 1, 0.36, 1)` (la que ya usan `sheet-in` y `pop`).

## Ideas por pantalla (lo que ya tenemos y lo que viene)

| Pantalla | Idea tomada |
|---|---|
| **Panel** (fase 1, hecha) | Franja oscura de resumen arriba ("Hoy: Q3,240 vendidos, 2 autorizaciones esperan"); tarjetas de módulo con su cifra y pastilla de estado en vez de "Fase N". |
| **Nueva empresa** (fase 1, hecha) | Ayuda debajo de cada campo; al crear, toast "✓ Empresa lista" y la lista de lo que se creó (tienda, bodega, cajón…). |
| **Productos** (fase 2) | Lista con buscador y chips de filtro (tipo, categoría, archivados). Producto nuevo en **pasos con riel**: 1 Qué es · 2 Presentaciones y códigos · 3 Precio · 4 Revisar. Aviso verde "código libre" / dorado "ese código ya es de…". |
| **Inventario y compras** (fase 3) | Recepción en pasos con riel; tarjetas por bodega con barra de existencias; Kardex como línea de tiempo. |
| **Vender y caja** (fase 4) | Chips de montos rápidos para el cobro (Q50, Q100, "exacto"); cierre a ciegas con tarjeta verde/dorada de diferencia; cifra que cuenta al cerrar. |
| **Clientes** (fase 5) | Tarjeta de crédito del cliente como Keel: "Q800 de Q2,000", barra y pastilla "Al día" / "Atrasado". Abono con hoja de movimiento rápido. |
| **Pendientes** (fase 6) | Diálogo de consecuencias para aprobar o rechazar; límites con control segmentado; bitácora en tabla con filtros. |
| **Reportes** (fase 7) | Barras por día con tooltip oscuro; tarjeta oscura "EVI sugiere" (reponer, liquidar lo que vence). |
