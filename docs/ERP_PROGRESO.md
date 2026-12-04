# Progreso del ERP — bitácora para retomar

Para leer al empezar una sesión nueva (después de `/clear`). Dice dónde estamos, qué está hecho, cómo se
usa cada pantalla, qué errores ya cometimos para no repetirlos, cómo trabajamos y **cuál es el siguiente paso**.

- Empresa de prueba: **Deposito Kandy** (abarrotería, régimen general). Proveedor de prueba:
  **Distribuidora Prueba** (NIT 12345678, contacto Pablo, teléfono guardado con 9 dígitos: está mal a propósito
  hasta que el usuario lo corrija).
- **Rama de trabajo: `erp/punto-venta`** (salió de `main` en `646d3a5`). `erp/base` ya se fusionó y no se usa más.
- Fases y reglas generales: `docs/ERP_APP.md`. Diseño: `docs/ERP_DISENO.md`. Pedidos: `docs/ERP_PEDIDOS.md`.
  Reglas del código: `AGENTS.md` y `EVI_SPEC.md`.
- SQL: `supabase/erp/` en orden (ver `supabase/erp/README.md`). **Corridos en Supabase: 01 a 30** (el 30, en
  su versión final con bonificaciones; es re-ejecutable).
- Última actualización: 4 de diciembre de 2026.

---

## 0. Dónde quedamos (leer primero)

1. Todo lo de compras y pedidos está en `main`: PR [kcutz45/evi#8](https://github.com/kcutz45/evi/pull/8),
   fusionado con «squash» como `646d3a5 Erp/base (#8)`. La verificación de GitHub («Lint, tipos y build») pasó.
2. Estamos en la rama nueva `erp/punto-venta`, sin cambios, todavía **sin subir** a GitHub.
3. **Siguiente paso: Fase 4, punto de venta y caja** (ver §7). Empezar por diseñar el flujo, no por código.

## 1. Qué está hecho

| Módulo | Pantallas | SQL |
|---|---|---|
| Marco y empresas | Barra lateral, selector de empresa, panel, crear empresa | 01, 13 |
| Catálogo | Productos, nuevo producto en pasos, ficha, listas de precios, categorías, códigos y etiquetas | 14–18 |
| Inventario | Existencias, inventario inicial, ajustes/mermas/traslados, Kardex, lotes pendientes | 03, 11, 19 |
| Compras | Proveedores (con régimen y días de pedido), recibir mercadería paso a paso (con bonificaciones y desglose de unidades), registrar compra, facturas, papeles pendientes, anular compra y anular entrega | 06, 11, 20, 21, 27, 28 |
| Pedidos a proveedores | Calendario semanal, nuevo pedido paso a paso, «Por llegar», recibir contra el pedido, cerrar/anular, mandar por WhatsApp | 29, 30 |
| Cuentas de dinero | `/caja/cuentas`: Cajón y bancos con saldo, agregar cuenta, archivar, movimiento con motivo en ventana emergente | 22, 24 (23 quedó reemplazada) |
| Reporte del contador | `/reportes-erp`: IVA del mes, libro de compras, movimientos, pagos, saldos al cierre, CSV, imprimir, corregir IVA de una factura | 25, 26 |

`/vender` y `/caja` todavía muestran «Módulo en construcción».

## 2. Cómo se usa cada pantalla

### Compras (`/compras`)
1. **Recibir mercadería** (`/compras/recibir`), en 4 pasos: ¿Quién la trajo? → ¿Dónde la guardás? (tienda o
   bodega) → ¿Qué llegó? (presentación, cantidad, costo, lote; «Agregar bonificación» en el mismo ticket) →
   **Revisar y guardar**: tarjeta grande «Entra a Tienda/Bodega», unidades que entran por producto, total,
   aviso si hoy ya se recibió del mismo proveedor y casilla «Sí, los revisé» si algún costo se ve raro.
   Quitar una bonificación pide confirmación. Cada línea muestra «Vas a recibir: … = 612 bolsas».
2. **Registrar compra**: se elige la recepción y se anota el papel con el total que dice. Si es régimen general
   y factura, EVI separa el 12 % de IVA. Compara con lo recibido en bodega y antes de guardar abre «¿Todo
   bien?» con de qué cuenta sale el dinero. Sin número → `PEND-…` para después.
3. **Facturas / compras registradas**: cabecera con números (deben, vencidas…), filtro por pestañas, buscador
   y grupos por mes. «Te faltan N papeles por anotar» lleva a completarlos.
4. **Anular compra** (dueño o gerente): pide motivo y qué pasa con la mercadería (se queda o sale). Sus pagos
   se anulan y el IVA se revierte. No se puede con mes cerrado, pagos compartidos, caja cerrada o notas de crédito.
5. **Anular entrega** (en «Papeles que faltan»): para una entrega que no llegó.
6. **Proveedores**: al escribir un NIT que ya existe avisa «Ese NIT ya es de «…»» con «Abrir ese» (en la
   recepción, «Elegir ese»), y no deja guardar el duplicado.

### Pedidos (`/compras/pedidos`)
- Cabecera compacta con números (toca pedir hoy, llegan hoy, por llegar, atrasados), semana, «Para hoy» y
  «Por llegar». Los días de cada proveedor se ponen en su ficha («¿Cómo le pedís?»).
- **Nuevo pedido** (`/compras/pedidos/nuevo`): proveedor → cuándo llega → qué le pedís (con bonificaciones) →
  revisar. Avisa si ya hay un pedido abierto con ese proveedor. Números `PE-000001…`.
- Al guardar se abre **«Pedido guardado: mandalo»**: mensaje escrito y editable, WhatsApp del proveedor (8
  dígitos → se le pone 502), «Abrir WhatsApp» (`wa.me`) o «Copiar». EVI nunca envía solo. «Mandar» en cada
  tarjeta lo vuelve a abrir; si ya llegó una parte, pide solo lo que falta.
- **Recibir** desde la tarjeta trae lo que falta del pedido. **Cerrar lo que falta / Anular pedido** pide motivo.
- «Cancelar» en los asistentes pregunta «¿Salir sin guardar?» si ya se anotó algo.

### Cuentas de dinero (`/caja/cuentas`)
- **Agregar cuenta**: banco (últimos 4 dígitos) o efectivo, con saldo inicial.
- **Movimiento** (en cada tarjeta): ventana de esa cuenta en 4 pasos (¿sale o entra? → motivo → cuánto → confirmar).
- Ningún saldo se corrige «porque sí»: todo cambio lleva motivo y queda en el libro.

### Reporte para el contador (`/reportes-erp`)
- Mes con ‹ ›. Arriba IVA a pagar, compras y ventas. Aviso si faltan papeles. Libro de compras con «Falta
  papel» y «Sin IVA · Corregir» (SQL 26). CSV e Imprimir.

## 3. Errores que cometimos (no repetir)

| Error | Qué pasó | Regla desde ahora |
|---|---|---|
| Corregir saldo sin motivo (SQL 23) | El contador no sabe qué pasó con el dinero | Todo cambio de dinero lleva motivo (SQL 24) |
| Ventana de movimiento como pantalla aparte | Se perdía el contexto de la cuenta | Acciones cortas = ventana emergente |
| Montos sin comas | No se distinguía 3000 de 3,000 | Campos de monto usan `escribirMonto` |
| `88,50` se leía como 8850 | Coma decimal tomada como de miles | `leerMonto`/`leerNumero` la rechazan con `AVISO_COMA` (`lib/formatCurrency.ts`). Nunca `Number()` directo |
| Jerarquía débil | Lo importante se perdía | Una pregunta por paso, el dato clave grande arriba |
| `text-mint-ink` sobre `bg-mint-soft` | Ilegible en modo oscuro | `text-mint-ink dark:text-mint-dark` |
| Pantallas angostas en PC | Se desperdiciaba espacio arriba y a los lados | Contenido a todo lo ancho; cabecera compacta `CabeceraPantalla` con los números |
| Columnas `lg:` dentro del panel del asistente | A 1024 px el panel mide poco y todo se desborda | Dentro de asistentes usar `xl:` para varias columnas |
| `flex-1` dentro de un `flex-col` | El buscador quedó de 20 px de alto | `flex-none xl:flex-1` |
| `<h1>` dentro de `<p>` | HTML inválido, error de hidratación | Contenedor `div` |
| Factura guardada con IVA Q0 | Se perdían Q1,925.86 de crédito | Se corrige con SQL 26, nunca editando tablas |
| Tipos viejos en `.next/types` | tsc falla tras borrar una ruta | Borrar esa carpeta en `.next/types` |
| Clases Tailwind inexistentes (`min-w-208`) | No aplican y no dan error | Escala o valores `[52rem]` |
| Quitar bonificación con un toque | Se borraba sin querer | Lo que borra algo pide confirmación en el mismo lugar |
| Cancelar a medio llenar | Se perdía todo sin preguntar | `CancelarConAviso` (falta: la barra lateral no pregunta) |
| Fusionar el PR con «squash» | `main` no reconoce los commits de la rama: el siguiente PR desde ella mostraría todo otra vez | Fusionar con **«Create a merge commit»**, o rama nueva desde `main` después de cada fusión |
| Teléfono de 9 dígitos tomado como válido | `wa.me` abría un número malo | `numeroWhatsApp`: 8 dígitos (+502) o 10 o más; si no, aviso |
| Informes de Codex sin revisar | Dijo que faltaba índice único de NIT (sí existía) y otras falsas alarmas | Verificar cada hallazgo de Codex en el código antes de actuar |

## 4. Líneas de diseño (resumen)

- **Paleta**: violeta `primary`, menta `mint` = dinero/positivo, dorado `gold` = avisos suaves (nunca rojo),
  `fuerte` para botones principales. Solo tokens, nunca hex.
- **Paso a paso** para formularios (al usuario le gusta): `RielPasos` + `BarraAccionesPaso`, una pregunta por
  paso, el último paso es «Revisar y guardar» con lo importante grande.
- **Avisos que no bloquean** (dorados) para lo que parece raro o repetido; **bloquear** solo lo que la base
  rechazaría (NIT duplicado, coma decimal, cantidades vacías).
- **Ventanas emergentes** (`Hoja`) para acciones cortas, con confirmación y resultado en la misma ventana.
- **Pantallas anchas** en PC; una columna en celular. Probar a 1024 px y a 1600 px, y en celular.
- **Siempre** estado de carga, vacío y error (con «Reintentar»). Errores sin perder lo escrito.
- **Textos** en voseo de Guatemala, moneda `Q1,250.00`. Todo usable con teclado. Revisar en modo oscuro.

## 5. Cómo trabajamos

- **Git**: el usuario pide los commits y el push (no hacerlos sin que lo pida, aunque AGENTS.md diga que no
  se hagan: su pedido manda). Una rama por fase (`erp/punto-venta` ahora). Mensajes en español estilo
  `feat(erp): …`. `gh` **no** tiene sesión en la computadora: el PR lo crea el usuario en su navegador, o
  que corra `gh auth login`. Al fusionar: «Create a merge commit».
- **Modelos** (para ahorrar tokens): Haiku lo mecánico, Sonnet componentes simples y revisores
  (`database-reviewer`, `typescript-reviewer`), Opus diseño, SQL contable e integración. Codex para pruebas de
  usuario y búsqueda de errores (ver memoria `codex-delegation`).
- Cada SQL nuevo pasa por `database-reviewer` antes de que el usuario lo corra en el SQL Editor de Supabase.
- **Editar archivos con tildes**: scripts de Python en el scratchpad (no heredoc por stdin) con
  `assert old in s` antes de reemplazar.
- Reglas del código: archivos ≤ 200 líneas, funciones ≤ 40, sin estilos en línea, sin hex, sin `any`,
  constantes en `lib/constants.ts`, cabecera PROPÓSITO / POR QUÉ EXISTE / DEPENDE DE / USADO EN.
  Arquitectura: services → hooks → lib (puras) → components (solo props).
- Antes de terminar: `npx tsc --noEmit` y `npm run lint` en verde, y probar en el navegador de la app
  (`localhost:3000`). **Crear datos de prueba solo con permiso** del usuario y anularlos después.
- Al final de cada tarea: resumen en español de qué archivos cambiaron y por qué.

## 6. Lo que falta, paso a paso

### Pendientes chicos de compras y dinero
1. Probar **Descargar libro de compras** e **Imprimir** con el contador.
2. **Notas de crédito de proveedores** y restarlas del IVA en el reporte (hoy es bruto).
3. Aviso si «Saldo al empezar» ya se usó en una cuenta.
4. Mensaje claro en el reporte cuando falla por permisos o falta un SQL (hoy dice «Revisá el internet»).
5. Pedidos: imprimir o PDF; guardar en el proveedor el número corregido en «Mandar»; preguntar antes de salir
   por la barra lateral con un asistente a medio llenar.
6. Pedidos B: **sugerencia de qué pedir** (mínimo + lo vendido): después del punto de venta.

### Fase 4 — Punto de venta y caja ← **siguiente**
7. Abrir caja con fondo, vender con lector, cobrar (efectivo, tarjeta, transferencia).
8. Cierre a ciegas y cuadre; faltante/sobrante va a `money_movements`.
9. Anulación de venta con motivo (ya existe `void_sale`).

### Fase 5 — Clientes y cobros
10. Clientes con crédito, abonos y estado de cuenta.
11. Pagos a proveedores desde compras (cuentas por pagar).

### Fase 6 — Dueño
12. Pendientes del dueño (autorizaciones), límites por rol, miembros.
13. **Cierre de mes** (`close_period`): después de cerrar, el reporte de ese mes ya no cambia.

### Fase 7 — Reportes
14. Ventas del día, Kardex, existencias bajas, por vencer, cuentas por cobrar y pagar.
15. Libro de ventas para el contador cuando haya ventas con FEL.

### Fase 8 — Limpieza
16. Borrar pantallas, servicios y tipos de EVI personal.

## 7. Siguiente paso concreto: diseñar el punto de venta

La base ya tiene casi todo: tablas en `05_dinero.sql` (`cash_registers`, `cash_sessions`, `cash_counts`,
`cash_movements`) y `07_ventas.sql` (`sales`, `sale_lines`, `sale_returns`…), y funciones en
`10_rpc_ventas_caja.sql`: `open_cash_session`, `confirm_sale`, `void_sale`, `close_cash_session`.
Las pantallas `/vender` y `/caja` están vacías («en construcción»).

1. Leer esas funciones SQL para saber qué `payload` esperan (no reescribirlas sin necesidad).
2. Escribir `docs/ERP_VENTAS.md` con el flujo (como `ERP_PEDIDOS.md`) y mostrárselo al usuario antes de
   programar: abrir caja (fondo por denominaciones) → vender (lector/buscador, cantidades, presentaciones,
   precio por lista y escalas) → cobrar (efectivo con vuelto, tarjeta, transferencia, mixto) → ticket →
   cierre a ciegas y cuadre → anular venta con motivo.
3. Programar por partes: `services/erp/ventaService.ts` → hooks → pantallas, empezando por abrir caja y vender en efectivo.
