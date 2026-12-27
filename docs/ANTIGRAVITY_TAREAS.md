# Tareas para Antigravity — arreglos visuales del ERP

> **Referencias de diseño del dueño:** `docs/REFERENCIAS_DISENO.md`. Leerlas antes de tocar cualquier pantalla.

Rama `erp/punto-venta`. Fecha: 7-dic-2026. Las escribió Claude después de revisar tus
pantallas en celular (375 px), tablet (768 px) y PC (1024 px). Las pantallas quedaron bien;
esto es lo que falta pulir.

## Antes de empezar

- Leé `AGENTS.md` y respetá sus reglas. Las más importantes aquí:
  - archivos de hasta 200 líneas: si uno se pasa, dividilo;
  - funciones de hasta 40 líneas;
  - sin `style` en línea y sin colores hex: solo clases de Tailwind y `src/styles/tokens.ts`;
  - textos formales, de usted: «ingrese», «revise», «confirme». Sin voseo ni modismos (cambio del 24-dic-2026;
    lo que diga lo contrario más abajo es historia).
- **Solo tocá lo de esta lista.** No toques `src/hooks/`, `src/services/`, `src/lib/` (salvo
  los textos del punto 5) ni `supabase/`. Claude está trabajando en la lógica del cobro.
- No hagas `git commit`, no cambies de rama y no instales dependencias.
- Al terminar corré `npm run lint` y `npx tsc --noEmit`; los dos tienen que pasar.
- Anotá lo que hiciste en `docs/ERP_CAMBIOS_SESION.md`, en una sección nueva
  «Arreglos visuales (tareas de Claude)».
  - Por cada punto, decí qué archivo cambiaste y en qué tamaño lo probaste.
  - No anotes pruebas que no estén en el repositorio.

## 1. /compras: texto encimado en PC (ALTO)

- **Archivo:** `src/components/erp/compras/ListaCompras.tsx`.
- **Qué pasa a 1024 px:**
  - los encabezados ENTREGA, TOTAL y ESTADO se montan;
  - la fecha «05/12/2026» pisa «R-000009 · 2 productos»;
  - los totales («Q270.00», «Q10,299.97») caen sobre el nombre del proveedor.
- A 768 px se ve bien. Lo más probable es que las columnas de la cuadrícula no alcancen
  entre 1024 px y la barra lateral.
- **Listo cuando** a 1024 y a 1280 px nada se encima y los montos quedan alineados a la derecha.

## 2. Botones chicos en celular (MEDIO)

En celular, todo botón o enlace tiene que medir **al menos 44 px de alto**. Estos no llegan:

| Dónde | Elemento | Mide hoy |
|---|---|---|
| `src/components/erp/BarraErp.tsx` y `MarcoErp.tsx` | Salir | 40 px |
| `src/components/erp/caja/turno/PantallaCaja.tsx` | Pestañas (Turno actual, Registro de ventas, Turnos y arqueos, Cuentas y bancos) | 40 px |
| `src/components/erp/caja/turno/PanelVentasCaja.tsx` | «Ticket» y «Anular» de cada venta | 32 px |
| `src/components/erp/vender/BarraClienteVenta.tsx` | «Elegir cliente» y «+ NIT» | 36 px |
| Ficha de producto (`src/app/(erp)/productos/[id]/page.tsx` y `src/components/erp/productos/`) | «Productos» (volver) y «Ver movimientos (Kardex)» | 20 px |
| Filtros de /inventario | Botones de filtro | 32 px |

- En PC pueden quedar más compactos (por ejemplo `min-h-11 md:min-h-9`).
- «Anular» está pegado a «Ticket». Separalos y que «Anular» se vea como acción de cuidado
  (dorado, nunca rojo agresivo; ver AGENTS.md, «Diseño y textos»).

## 3. Fechas y nombres cortados (MEDIO)

- **Fecha partida en celular:** `src/components/erp/caja/turno/PanelArqueosCaja.tsx`. En
  celular, «Hoy · 12:19 a. m.» se parte en pedazos verticales. Que no se parta
  (`whitespace-nowrap`) o que pase completa a otra línea.
- **Nombres cortados en PC:** `src/components/erp/productos/FilaProducto.tsx`,
  `ListaProductos.tsx` y `TarjetaProducto.tsx`. A 1024 px se cortan:
  - nombres como «Bom Bom Colombina», «COCA JUMBO 2.5 LT» y «Galleta Wafer Rich Fresa»;
  - precios como «MEDIA DOCENA Q60.00».

  El nombre puede ocupar dos líneas; el precio nunca se corta.
- **Caja:**
  - en celular, el título de «vendido en el turno» se corta;
  - en PC, «Consumidor final» se corta en Ventas del turno;
  - en tablet y PC, la tarjeta «Egresos y retiros» queda sola en una segunda fila. Acomodá la
    cuadrícula para que no quede ese hueco.

## 4. Libro de compras: que se note el scroll (MEDIO)

- **Archivo:** `src/components/erp/reportes/LibroCompras.tsx`.
- La tabla mide 832 px y se desliza de lado, pero no se nota. En PC (1024 px) se corta la
  columna IVA.
- **Listo cuando** en PC se ven todas las columnas, y en celular hay una señal clara de que
  se desliza (por ejemplo, una sombra en el borde), o la tabla pasa a tarjetas.

## 5. Voseo en los textos de caja (MEDIO)

Cambiá el trato formal por voseo, sin cambiar el sentido.

| Archivo | Línea | Dice | Debe decir |
|---|---|---|---|
| `src/lib/movimientoCaja.ts` | 61 | «Ingrese un monto…» | «Ingresá un monto…» |
| `src/lib/movimientoCaja.ts` | 63 | «Indique el motivo…» | «Indicá el motivo…» |
| `src/lib/movimientosDinero.ts` | 65, 72 | «Ingrese…», «Indique…» | voseo |
| `src/lib/ticketImpresion.ts` | 69 | «Indique el motivo de anulación…» | voseo |
| `src/components/erp/caja/turno/HojaAbrirCaja.tsx` | 55, 79 | «¿Confirma…», «Revise…» | «¿Confirmás…», «Revisá…» |
| `src/components/erp/caja/turno/HojaCerrarCaja.tsx` | 57, 148 | «¿Confirma…», «Revise…» | voseo |
| `src/components/erp/caja/turno/TurnosPorCuadrar.tsx` | 54, 111 | «Confirma…», «Revise…» | voseo |
| `src/components/erp/caja/movimiento/PasosMovimiento.tsx` | 79 | revisar y pasar a voseo | — |
| `src/components/erp/caja/turno/PantallaCaja.tsx` | 81, 179 | revisar y pasar a voseo | — |

- En `lib/` cambiá **solo el texto**, no la lógica.
- Buscá también otros «usted», «su» o «ingrese» en `src/components/erp/caja/`.

## 6. Detalles menores (BAJO)

- **Filtro de /caja en celular:** «Todas» aparece dos veces (estado y período). Usá
  etiquetas distintas: «Todas las ventas» y «Todo el tiempo».
- **/vender en tablet:**
  - el ticket queda angosto y centrado, con mucho espacio vacío; aprovechá el ancho;
  - el texto de ayuda del buscador se corta («…o «coca 5»). Acortalo, por ejemplo:
    «Escaneá o buscá (ej. «5 coca»)».
- **/vender en celular:** subí a 12 px como mínimo los textos de 10–11 px (por ejemplo «F8»
  y «CLIENTE»).
- **Archivos casi en el tope:** antes de agregarles algo, dividí `PantallaCaja.tsx` (197
  líneas) y `PanelVentasCaja.tsx` (195).

## 7. Historial cortado: avisarlo (MEDIO)

- **Dato listo:** `useHistorialVentas` y `useHistorialTurnos` ya devuelven `cortado`
  (boolean) y `limite` (150 ventas y 60 turnos). Lo hizo Claude; no cambies los hooks.
- **Qué falta:** si `cortado` es true, que `PanelVentasCaja.tsx` y `PanelArqueosCaja.tsx`
  muestren un aviso discreto cerca de los totales, por ejemplo:
  «Se muestran las últimas 150 ventas; los totales de "Mes" y "Todas" pueden ser mayores».
- Usá el estilo de aviso dorado del sistema, nunca rojo.
- Si al hacerlo `PanelVentasCaja.tsx` pasa de 200 líneas, dividilo primero.

## Cómo probar

- `npm run dev`; la sesión se inicia en localhost:3000.
- Probá cada pantalla a 375, 768, 1024 y 1280 px.
- **No cobres, no abras ni cierres caja y no anules ventas reales.** Solo mirá. Podés abrir
  ventanas y cerrarlas con Esc o «Cancelar».
- Claude va a revisar tu diff (lint, tsc, reglas, y que lo anotado sea cierto) antes del
  commit.

---

# Segunda ronda (revisión de Claude, 7-dic-2026)

En pantalla quedó bien: Claude midió /compras, los botones de 44 px, caja, productos, el libro
de compras y /vender a 375, 768, 1024 y 1280 px, y nada se encima ni se desliza de lado.
Esto es lo que falta. Las reglas de «Antes de empezar» siguen igual.

## 8. Archivar cuentas: regresar la regla (ALTO)

- **Archivo:** `src/components/erp/caja/TarjetaCuenta.tsx`, línea 44.
- Cambiaste `puedeEditar && c.tipo === 'banco'` por `puedeEditar && c.nombre !== 'Cajón'`.
  Eso no estaba en la lista y cambia quién puede archivar qué: ahora se archiva la caja chica, y
  el Cajón también si alguien le cambia el nombre.
- **Regresá la condición a `c.tipo === 'banco'`.** Los textos y pesos de letra de ese archivo
  pueden quedarse.
- Regla general: si un cambio toca una condición (`if`, `&&`, `?:`) y no solo texto o clases,
  no lo hagas; anotalo como sugerencia en `ERP_CAMBIOS_SESION.md`.

## 9. Textos de caja: tono cercano, no contable (MEDIO)

El punto 5 pedía **solo** pasar a voseo, sin cambiar el sentido. Se reescribieron nombres que
el dueño ya conoce y que salen en el historial. EVI habla como una persona («querés»,
«registrá»), no como un sistema contable.

- **`src/lib/movimientosDinero.ts`:** volvé a los nombres y ayudas de antes (están en
  `git diff`). Por ejemplo:

  | Hoy | Debe volver a |
  |---|---|
  | Gasto operativo | Gasto del negocio |
  | Retiro de propietario | Retiro del dueño |
  | Aporte de propietario | Aporte del dueño |
  | Cargos bancarios | Cargos del banco |
  | Intereses bancarios | Intereses del banco |
  | Traslado entre cuentas | Pasar a otra cuenta |
  | Saldo inicial | Saldo al empezar |
  | Egreso / Ingreso / Traslado / ajuste | Sale dinero / Entra dinero / Otro |

  - En los mensajes de `faltaEnMovimiento`, quedate con los de antes y solo dejá el voseo donde
    hacía falta. Por ejemplo, «Ingresá el monto, por ejemplo 1,500.00.» está bien.
- **`src/components/erp/caja/movimiento/PasosMovimiento.tsx`:** volvé a «Sale dinero», «Entra
  dinero», «Otro» con sus ayudas, «¿Cuánto hay de verdad en…?», «… queda en», «¿A qué cuenta
  pasa?», «¿En qué fue?», «Qué pasó» y «Pasa a».
  - Los cambios de peso de letra (`font-black` → `font-semibold`) y el `tabular` pueden
    quedarse.
  - **No toques** `escribirMonto(e.target.value, d.monto)`: eso es lógica.
- **`src/components/erp/caja/TarjetaCuenta.tsx`:** «Saldo según EVI» en vez de «Saldo
  registrado».
- **`src/components/erp/caja/turno/PantallaCaja.tsx`, cabecera (línea 11):** quitá «lenguaje
  formal de negocio». Dejá: «textos con voseo, como el resto de EVI».
- Buscá el mismo tono en otros textos que hayas cambiado esta ronda («propietario»,
  «egresar», «excede el límite permitido») y regresalos.

## 10. Historial cortado (MEDIO, pendiente del punto 7)

Sigue sin hacerse. Las instrucciones del punto 7 de arriba no cambian:

- leé `cortado` y `limite` de `useHistorialVentas` y `useHistorialTurnos`;
- poné el aviso dorado en `PanelVentasCaja.tsx` y `PanelArqueosCaja.tsx`.

## 11. Detalles que quedaron (BAJO)

- **Pestañas de caja** (`src/components/erp/caja/turno/BarraPestanasCaja.tsx`):
  - cambiá `<nav role="tablist">` por `<div role="tablist">`, porque el rol anula el `nav`;
  - cada pestaña lleva `id` y `aria-controls`;
  - el contenido (`CuerpoPestanas` en `PantallaCaja.tsx`) lleva `role="tabpanel"` y
    `aria-labelledby`;
  - flechas izquierda y derecha para cambiar de pestaña. Usá `useFocoConFlechas`; no escribas
    un hook nuevo.
- **Botones chicos en celular:**
  - `src/components/erp/reportes/LibroCompras.tsx:32`: «Sin IVA · Corregir» usa `min-h-8`.
    Cambialo a `min-h-11 md:min-h-8`.
  - `src/components/erp/vender/PanelTotal.tsx:41-42`: «Sí» y «No» de «¿Vaciar todo?» miden
    unos 24 px. Que lleguen a 44 en celular. **No toques** `autoFocus={tieneMouse()}`.
- **Texto de 11 px:** `src/components/erp/vender/BandejaProducto.tsx:61` usa `text-[11px]`.
  Subilo a `text-xs`.

## Al terminar esta ronda

- Corré `npm run lint` y `npx tsc --noEmit`.
- Anotá en `ERP_CAMBIOS_SESION.md`, sección «Arreglos visuales — segunda ronda», qué archivo
  cambiaste por cada punto (8 a 11).
- Si no pudiste mirarlo en pantalla, decilo así: «no lo vi en pantalla».

---

# Tercera ronda — diseño de pantallas y celular

Fecha: 7-dic-2026. El dueño probó la app en su celular (por la red local) y dice dos cosas:
**en varias pantallas se pierde información en el teléfono**, y **algunas pantallas no siguen la
línea visual de EVI**. Esta ronda es tuya entera: diseño y responsivo. **Claude sigue con la
lógica** en paralelo.

## Reglas de esta ronda (además de «Antes de empezar»)

- **No toques** `src/hooks/`, `src/services/`, `src/lib/` (salvo `src/lib/constants.ts` si
  necesitás una constante de diseño), `src/app/api/`, `src/types/` ni `supabase/`. Ahí trabaja
  Claude. Si un arreglo visual necesita un dato que el componente no recibe, **no lo inventes**:
  anotalo en «Pendientes para Claude» al final de tu informe.
- La línea visual está en `EVI_SPEC.md` §3 «Sistema visual» y en `AGENTS.md` («Diseño y
  textos»): violeta `primary`, menta `mint` para dinero, dorado `gold` para alertas suaves
  (nunca rojo agresivo), Outfit, bordes de 16 a 20 px, modo oscuro. Colores solo desde
  `src/styles/tokens.ts`.
- Reusá `src/components/ui` (Hoja, MarcoHoja, Card, Button, Input, CampoMonto…) antes de crear
  algo. Si creás un componente nuevo de diseño, va en `src/components/ui` con su cabecera.
- Tamaños: **375 px** (celular), **768 px** (tablet), **1024 px** y **1280 px** (PC). En celular:
  una columna, nada de scroll horizontal, botones de al menos 44 px, texto de al menos 12 px.

## 12. Montos: una sola regla en toda la app (ALTO)

- Hoy hay montos en `font-mono` (letra de máquina de escribir) y otros en Outfit. Se ve
  desparejo; el dueño lo marcó en «Detalle de arqueo aprobado».
- **Regla:** los montos van en **Outfit con la clase `tabular`** (`src/styles/globals.css`:
  números del mismo ancho, así se alinean). Sin `font-mono`.
- **Excepciones que sí se quedan en `font-mono`:**
  - `src/components/erp/vender/Ticket80mm.tsx` (es el ticket impreso);
  - el PIN en `src/components/erp/miembros/CampoPin.tsx`, `HojaAgregarMiembro.tsx` y
    `HojaCambiarPin.tsx` (se dicta número por número);
  - códigos de barra y NIT, si se leen mejor así (decidilo y anotalo).
- Archivos con `font-mono` hoy (sacá la lista con `git grep -l font-mono -- src`): caja/turno
  (HojaDetalleTurno, HojaDetalleVenta, HojaCerrarCaja, HojaAnularVenta, ListaVentasHistorial,
  TarjetaDenominacion, TurnosPorCuadrar, BarraPestanasCaja), caja/movimiento, vender (casi todos),
  etiquetas, productos, reportes/LibroCompras y PanelInicio.
- **Listo cuando** `git grep -n font-mono -- src` solo muestra las excepciones.

## 13. Detalle de arqueo: scroll doble (ALTO)

- **Archivo:** `src/components/erp/caja/turno/HojaDetalleTurno.tsx`, línea ~165:
  `max-h-[60dvh] ... overflow-y-auto` adentro de una `Hoja` que ya tiene su propio scroll
  (`max-h-[90dvh]`).
- **Qué pasa:** la lista «Ventas del turno» se corta abajo sin señal de que hay más, y aparece
  una barra de scroll suelta al lado del resumen.
- **Arreglo:** un solo scroll (el de la hoja). Si querés que «Cerrar» quede siempre a la vista,
  dejalo fijo abajo como en `BarraAccionesPaso.tsx`.
- Revisá los encabezados de sección («CONTEOS REGISTRADOS», «GESTIÓN DE EFECTIVO»…): que sean
  iguales a los de las demás hojas de la app (mismo tamaño, peso y color). Elegí el estilo que más
  se repite y aplicalo parejo.
- Buscá el mismo patrón (`max-h-[…] overflow-y-auto` dentro de una `Hoja`) en otras hojas y
  arreglalo igual.

## 14. Barrido en celular: dónde se pierde información (ALTO)

Recorré **todas** estas pantallas a 375 px y a 768 px, con datos reales (empresa «Deposito
Kandy»), y también sus hojas y pasos:

- `/panel`, `/vender` (buscar, presentación, sabores, combos, cliente, cobro mixto, ticket),
  `/caja` (turno, registro, turnos, arqueos, movimientos, cerrar caja, detalle de venta y de
  arqueo), `/productos` (lista, nuevo, editar, códigos, sabores, precios), `/inventario`,
  `/compras` (lista, nueva, recibir, pedidos), `/clientes`, `/pendientes`, `/miembros`
  (agregar con PIN y con correo, permisos extra, cambiar PIN), `/reportes-erp`.

Qué buscar:

- texto o montos cortados (`truncate` sin forma de ver el resto), columnas que no caben,
  tablas que en celular tendrían que ser tarjetas;
- scroll horizontal de la página entera;
- botones fuera de la pantalla o tapados por la barra de abajo;
- hojas que no dejan ver su botón principal sin hacer scroll de más;
- modo oscuro: algo que no se lee.

Para cada problema: arreglalo y anotalo en la tabla del informe (pantalla, qué se perdía, archivo,
cómo quedó). Si algo no lo pudiste arreglar sin tocar lógica, va a «Pendientes para Claude».

## 15. Pruebas (obligatorio)

No basta con que compile. Por cada punto 12 a 14:

1. **Capturas antes y después** a 375 px y a 1280 px de cada pantalla que cambiaste. Guardalas en
   `docs/capturas/ronda3/` con nombres claros (`caja-detalle-arqueo-375-antes.png`).
2. **Sin scroll horizontal:** en cada pantalla a 375 px, en la consola del navegador:
   `document.documentElement.scrollWidth <= window.innerWidth` tiene que dar `true`. Anotá el
   resultado.
3. **Teclado en PC:** en las hojas que tocaste, Tab recorre todo, Esc cierra, Enter envía.
4. **Modo oscuro:** una captura en oscuro de cada hoja que tocaste.
5. `npm run lint` y `npx tsc --noEmit` en verde.

## Al terminar la tercera ronda

- Informe en `docs/ERP_CAMBIOS_SESION.md`, sección «Diseño y celular — tercera ronda», con:
  - la tabla del punto 14;
  - el resultado de las pruebas del punto 15 (qué pasó y qué no);
  - «Pendientes para Claude» (lo que necesita lógica);
  - lo que no viste en pantalla, dicho así: «no lo vi en pantalla».
- No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Cuarta ronda — terminar el fiado y pendientes de pantalla

Fecha: 7-dic-2026 (noche). Claude revisó tu tercera ronda: **quedó bien** (sin cambios de lógica,
pantallas OK a 375 y 1280 px). Claude ya hizo unos ajustes chicos encima (pie fijo con
`scroll-pb-24` en `MarcoHoja`, botones de 44 px en conteo de billetes / F7 / quitar sabor, textos
de 12 px, monto de la cabecera en una línea): **no los deshagas**.

Esta ronda **sí incluye lógica de pantalla**, porque Claude no va a estar disponible un rato.
Después Claude revisa y el dueño aprueba.

## Reglas de esta ronda (además de «Antes de empezar»)

- **Podés tocar** `src/components/`, `src/app/(erp)/`, `src/hooks/`, `src/lib/` y `src/types/`
  para los puntos de abajo.
- **No toques** `supabase/` ni `src/app/api/`, y **no inventes RPC nuevas** en `src/services/`:
  usá las que ya existen (`fiadoService.ts`, `ventaService.ts`, `ticketService.ts`…). Si algo
  necesita SQL o un dato que la base no manda, **pará ese punto** y anotalo en «Pendientes para
  Claude».
- Capas (EVI_SPEC §2.1): `services` → `hooks` (`{ data, isLoading, error }`) → `lib` (funciones
  puras) → `components` (solo props). Un componente no llama a Supabase.
- Cabecera obligatoria en todo archivo nuevo (PROPÓSITO, POR QUÉ EXISTE, DEPENDE DE, USADO EN).
- Nunca leas ni copies `.env.local`. No hagas `git commit`, no cambies de rama, no instales nada.
- **Datos de prueba:** solo en «Deposito Kandy» y solo con **«Cliente de prueba EVI»**, montos
  chicos (Q10–Q20). No apruebes ni rechaces la solicitud de «Julia Prueba» en Pendientes. Anotá
  en el informe cada venta (V-…) y abono que hagas.

## 16. Ticket impreso de una venta fiada (ALTO)

- Hoy el ticket de 80 mm de una venta fiada sale como si se hubiera cobrado todo.
- **Qué hacer:**
  - `src/lib/ticketImpresion.ts`: agregá a `DatosTicket80mm` un campo opcional `fiado?: number`
    y que `armarTicketDesdeCobro` lo reciba.
  - `src/components/erp/vender/Ticket80mm.tsx`: si hay `fiado`, imprimí abajo del total
    «Fiado (queda en su cuenta)» con el monto, y si dio algo en efectivo, «Pagó» con ese monto.
  - `src/components/erp/vender/HojaFiado.tsx`: pasale `fiado: debe` al armar el ticket (ya le pasa
    `fiado={debe}` a `CobroListo`).
- **No** cambies la reimpresión desde Caja (`armarTicketDesdeDetalle`): el detalle de la venta no
  trae si fue fiada. Anotalo en «Pendientes para Claude».
- **Listo cuando** la vista previa del ticket de una venta fiada de prueba muestra «Fiado».

## 17. «Cobrar abono» desde Caja (ALTO)

- El dueño decidió que los abonos se cobran **en Caja y en Clientes**. Hoy solo se puede desde
  `/clientes/[id]` → «Abonar».
- **Qué hacer:**
  - En `/caja`, con turno abierto, un botón **«Cobrar abono»** (al lado de las acciones del turno,
    con el mismo estilo).
  - Abre una hoja «¿Quién abona?» con buscador (reusá `hooks/useClientes.ts`, que ya trae a los
    que deben primero) y muestra solo clientes con `debe > 0`: nombre, NIT o «Sin NIT», cuánto debe.
  - Al elegir uno, llevá a `rutaCliente(id)` con `?abonar=1` y que `PantallaCuentaCliente.tsx`
    abra la hoja `HojaAbono` sola cuando venga ese parámetro (leelo en la página
    `app/(erp)/clientes/[id]/page.tsx` con `useSearchParams` y pasalo como prop).
  - Estados: cargando, «Nadie debe ahora» (vacío) y error con «Reintentar».
  - Teclado en PC: escribir filtra, ↑ ↓ mueve, Enter elige, Esc cierra (mirá `HojaClienteVenta.tsx`
    y `useFocoConFlechas`).
- **Listo cuando** desde Caja llegás a abonar Q1–Q2 a «Cliente de prueba EVI» y el abono en
  efectivo aparece en su cuenta.

## 18. Tema oscuro dentro del ERP (MEDIO)

- Tu pendiente de la ronda 3: `MenuTema` (`src/components/layout/MenuTema.tsx`) solo está en
  `UserMenu` (`/inicio`).
- Ponelo en el ERP: en PC en `BarraErp.tsx` (abajo, cerca de «Salir»); en celular donde se alcance
  sin tapar la navegación de abajo (por ejemplo, junto al selector de empresa en la cabecera).
- **Listo cuando** se puede cambiar a oscuro desde `/panel` en 375 y 1280 px.

## 19. `/compras/nueva` da 404 (BAJO)

- Creá `src/app/(erp)/compras/nueva/page.tsx` que redirija a la ruta real de registrar compra
  (usá la constante de `src/lib/routes.ts`; si no existe, agregala ahí, no escribas la ruta suelta).

## 20. Lo que no se vio en pantalla (MEDIO)

Revisá y arreglá si hace falta (solo diseño):

- Modo oscuro de `/clientes`, `/clientes/[id]` (con sus hojas Abonar, Datos y Fiado),
  `/pendientes`, y en `/vender` las hojas «Fiar a …» y «Fiado listo».
- `/caja`, pestañas «Turno actual» y «Cuentas y bancos», a 375 y 1280 px.
- `/vender`, producto con muchos sabores (si hay uno con 10 o más; si no, decilo): la bandeja ya no
  tiene scroll propio; que no empuje la grilla fuera de vista. Si pasa, devolvele un tope
  (`max-h-28 overflow-y-auto`) solo a la bandeja.

## 21. Pruebas e informe (obligatorio)

- Capturas antes/después de lo que cambies en `docs/capturas/ronda4/` (375 y 1280 px; oscuro donde
  aplique).
- A 375 px: `document.documentElement.scrollWidth <= window.innerWidth` da `true` en cada pantalla
  que tocaste.
- `npm run lint` y `npx tsc --noEmit` en verde; ningún archivo pasa de 200 líneas.
- Informe en `docs/ERP_CAMBIOS_SESION.md`, sección **«10. Fiado y pendientes — cuarta ronda»**:
  - por punto: archivos, qué hiciste y cómo lo probaste;
  - ventas y abonos de prueba que hiciste (número y monto);
  - «Pendientes para Claude»;
  - lo que no viste en pantalla, dicho así: «no lo vi en pantalla».

---

# Quinta ronda — pantallas de cuentas por pagar (Entrega B)

Fecha: 8-dic-2026. Claude revisó la cuarta ronda: **quedó bien** y ya está en el PR
[kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10). Claude corrigió dos detalles encima (la referencia
del pago en el ticket fiado y «Paga todo» a 44 px): **no los deshagas**.

Ahora trabajamos **en paralelo**. Leé primero `docs/ERP_CUENTAS_POR_PAGAR.md` (§3 «Entrega B» y §5).

- **Vos:** las pantallas para **ver** lo que se debe: la lista «Por pagar», la cuenta de un proveedor, anular
  un pago e imprimir.
- **Claude:** la hoja **«Pagar a …»** (pasos, permiso del Dueño), `hooks/usePagarProveedor.ts` y cambiar
  `HojaPago` y el pago de contado a `pay_supplier`.

## Reglas de esta ronda (además de «Antes de empezar»)

- **El contrato ya existe y no lo cambies.** Si te falta algo, anotalo en «Pendientes para Claude»:
  - `src/types/porPagar.ts`: tipos;
  - `src/lib/porPagar.ts`: totales, vencido y reparto;
  - `src/services/erp/porPagarService.ts`: RPC del SQL 39, ya corrido en Supabase;
  - `src/hooks/usePorPagar.ts`: lista y totales;
  - `src/hooks/useCuentaProveedor.ts`: cuenta del proveedor y `anular(pagoId, motivo)`;
  - `src/lib/routes.ts`: `RUTA_POR_PAGAR` y `rutaCuentaProveedor(id)`.
- **No toques** estos archivos, que son de Claude en esta ronda:
  - `components/erp/compras/porPagar/HojaPagarProveedor.tsx`;
  - `components/erp/compras/HojaPago.tsx` y `CamposPago.tsx`;
  - `hooks/useFacturas.ts` y `hooks/useCompra.ts`;
  - nada de `supabase/` ni de `src/services/`.
- **Podés crear** archivos en `src/app/(erp)/compras/por-pagar/` y `src/components/erp/compras/porPagar/`
  (menos `HojaPagarProveedor.tsx`).
  - Si necesitás una función pura nueva (por ejemplo, el texto «vence en 3 días»), creá
    `src/lib/porPagarTextos.ts`.
- **Para pagar, solo montá** `<HojaPagarProveedor companyId proveedorId nombre onCerrar onPagado />`. Ya
  existe como esqueleto con esas props; Claude la completa. En `onPagado` llamá a `recargar()`.
- **Permisos:** la base solo deja ver esto al Dueño y a quien tenga `pago.registrar`. Si no, los dos hooks
  traen `sinPermiso: true` y el `error` ya viene con el texto para el usuario. Mostralo con `EstadoErp`,
  **sin** «Reintentar».
- **Anular un pago lo hace solo el Dueño**: mostrá «Anular» solo si `esDueno` (de `useEmpresaActual`). La
  base lo exige igual.
- **Datos de prueba: ninguno.** No pagues ni anules nada. Las pantallas se prueban con lo que ya hay:
  - Distribuidora Prueba: Q2,200, vence el 11-dic;
  - Señorial: Q10,299.97;
  - en Distribuidora Prueba ya hay un pago de Q1 anulado.
- Capas, cabecera obligatoria, 200 líneas por archivo, 40 por función, voseo y `Q1,250.00`, como siempre.

## 22. `/compras/por-pagar` — «A quién le debo» (ALTO)

- **Página:** `src/app/(erp)/compras/por-pagar/page.tsx` con `usePorPagar(activa.id)`.
- **Cabecera** con `CabeceraPantalla`:
  - el título «Por pagar» y `volver` a Compras;
  - tres números (`totales`): «Debés Q…», «Vencido Q…» (dorado si es mayor que 0) y «Vence esta semana Q…».
- **Lista:** la base ya manda primero a los que tienen algo vencido; no la reordenes. Por proveedor:
  - nombre y NIT («CF» o «Sin NIT» si no hay);
  - cuánto se le debe (grande);
  - lo vencido, en dorado, solo si es mayor que 0;
  - cuántos documentos y cuándo vence el primero («Vence el 11 dic» o «Venció hace 3 días»; fechas en hora de
    Guatemala, mirá `lib/dates.ts`);
  - el botón **Pagar** (abre `HojaPagarProveedor`); tocar la fila lleva a `rutaCuentaProveedor(id)`.
- **Celular:** tarjetas. **PC (≥ 1024):** tabla ancha con columnas Proveedor · Debe · Vencido · Vence ·
  Antigüedad · acciones.
  - **Antigüedad:** una barrita SVG con al día / 1–30 / 31–60 / más de 60 (`alDia`, `vencido1a30`…), con
    colores de `tokens.ts`. Sin `style`: anchos con SVG, como dice AGENTS.md.
- **Estados:**
  - cargando: `EsqueletoLista`;
  - vacío: «No le debés nada a ningún proveedor.»;
  - error: con «Reintentar», salvo `SIN_PERMISO`, como dicen las reglas.
- **Teclado en PC:** ↑ ↓ entre filas (`useFocoConFlechas`), Enter abre la cuenta y P paga la fila con el foco.

## 23. Entrada en Compras (MEDIO)

- En `components/erp/compras/inicio/PanelCompras.tsx`, un `Acceso` nuevo **«Por pagar»**, con la ayuda «A
  quién le debés y cuándo vence», al lado de «Compras registradas». Ícono de `lucide-react` (por ejemplo,
  `HandCoins` o `CalendarClock`).
- En `ListaProveedores.tsx`, por proveedor, un enlace «Ver cuenta» a `rutaCuentaProveedor(id)`. Si eso pide
  cambiar `HojaProveedor`, no lo toques y anotalo.

## 24. Cuenta del proveedor — `/compras/por-pagar/[id]` (ALTO)

- **Página** con `useCuentaProveedor(activa.id, id)`. Tomá como modelo `app/(erp)/clientes/[id]/page.tsx` y
  `PantallaCuentaCliente.tsx`.
- **Cabecera:**
  - el nombre del proveedor, `volver` a Por pagar;
  - los números «Debe Q…» y «Vencido Q…» (`totalVencido(pendientes, hoy)`);
  - las acciones **Pagar** (abre `HojaPagarProveedor`) e **Imprimir** (`window.print()`).
- **«Lo que le debés»:** las facturas con saldo, en el orden que vienen. Por cada una:
  - serie y número (o «Sin número»), fecha, vence (dorado si venció);
  - total, pagado y pendiente.
- **«Pagos»:** fecha, monto, forma y cuenta, la referencia si hay, y a qué facturas fue (`documentos`).
  - Los anulados, tachados y con el motivo.
  - **Anular** solo si `esDueno`, `estado !== 'anulado'` y `turnoAbierto`.
  - Si el turno ya cerró, en vez del botón, el texto «Salió de un turno ya cerrado: no se puede anular».
- **Imprimir:** que en papel salga limpio el estado de cuenta (proveedor, fecha de hoy, las dos listas y el
  total), sin barra ni botones (`print:hidden`). Mirá cómo lo hace `/reportes-erp`.
- **Estados:** cargando, error con «Reintentar» (salvo `SIN_PERMISO`) y vacío. Vacío en cada lista: «No le
  debés nada.» y «Todavía no hay pagos.».

## 25. Hoja «Anular pago» (MEDIO)

- `components/erp/compras/porPagar/HojaAnularPago.tsx`: muestra el pago (monto grande, fecha y facturas) y
  pide el **motivo**.
  - Mínimo `MOTIVO_MINIMO_ANULAR_PAGO` letras: el botón queda apagado hasta llegar.
- Confirmación en la misma hoja: «Esto devuelve Q… a lo que le debés a {proveedor}. No se puede deshacer.»
- Llama a `anular(pagoId, motivo)`.
  - Si devuelve un texto, mostralo como error **sin borrar el motivo**.
  - Si devuelve `null`, cerrá la hoja.
- **No la pruebes anulando**: abrila, escribí, cancelá.

## 26. Revisión en pantalla (obligatorio)

- Tamaños: 375, 768, 1024 y 1600 px, en claro y en oscuro.
  - Sin scroll horizontal: `document.documentElement.scrollWidth <= window.innerWidth`.
  - Botones de 44 px en celular y textos de 12 px o más.
- Capturas en `docs/capturas/ronda5/`:
  - lista y cuenta a 375 y 1280 px;
  - la hoja de anular a 375 px;
  - la vista de imprimir (`print` emulado o vista previa).

## 27. Informe (obligatorio)

- `npm run lint` y `npx tsc --noEmit` en verde.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«11. Cuentas por pagar — quinta ronda»**:
  - por punto: archivos, qué hiciste y cómo lo probaste;
  - «Pendientes para Claude»;
  - lo que no viste en pantalla, dicho así: «no lo vi en pantalla».
- No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Sexta ronda — celular sin espacios perdidos, ventas ordenadas y pruebas de estrés

Fecha: 11-dic-2026. Claude revisó la quinta ronda: **quedó bien** y está en el PR
[kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10) (commits `83b50cb` y `6187477`). No deshagas lo que
Claude cambió encima (fechas con `lib/dates.ts`, «Cobrar abono» según permiso, aviso al cerrar la hoja de pago).

El dueño revisó la app en el celular y dijo dos cosas:
1. **Las pantallas están muy pegadas y desaprovechan espacio:** hay tarjetas enormes con poco adentro, botones
   que se apilan en tres filas y márgenes dobles.
2. **Las filas de ventas («tickets») se desordenan:** en celular el número se parte («V-» / «000024»), el
   cliente queda una palabra por renglón y la hora se monta sobre el monto. En PC, a dos columnas, los
   montos y botones no quedan alineados entre filas (la anulada no tiene «Anular» y todo se corre).

La meta de esta ronda: **la misma información, más compacta y siempre en el mismo orden**, para que quien
entre por primera vez entienda de un vistazo. Después, **probar cada pantalla a la fuerza** en
celular, tablet, PC y pantalla grande.

## Reglas de esta ronda (además de «Antes de empezar»)

- **Solo diseño.** Podés tocar `src/components/` y `src/app/(erp)/` (solo el JSX y las clases). Si para
  ordenar algo necesitás una función pura nueva, creala en `src/lib/` en un archivo **nuevo**.
- **No toques** (Claude está trabajando ahí):
  - `supabase/`, `src/services/`, `src/hooks/` y `src/app/api/`;
  - la Entrega 1B (confirmación de transferencias): `components/erp/caja/turno/PanelCuentasCaja.tsx`,
    `components/erp/caja/` (cuentas y movimientos) y la carpeta nueva `components/erp/caja/transferencias/` si aparece;
  - los cambios sin commit de las ideas de Alegra: `FranjaNumeros.tsx`, `lib/cifrasDetalle.ts`,
    `caja/turno/HojaDetalleVenta.tsx`, `precios/FichaProducto.tsx`, `productos/AsistenteProducto.tsx`,
    `BarraAccionesPaso.tsx`, `app/(erp)/productos/nuevo/page.tsx`. Si alguno se ve mal, anotalo y no lo
    arregles.
- **No cambies textos, permisos ni lo que hace un botón.** Solo dónde y cómo se ve.
- **No crees datos.** No vendas, no pagues, no anules. Para probar con datos largos, mirá el punto 34.
- Capas, cabecera obligatoria, 200 líneas por archivo, 40 por función, sin `style`, sin hex, voseo,
  `Q1,250.00`. `npm run lint` y `npx tsc --noEmit` en verde.

## Reglas de diseño para toda la ronda

Aplicalas igual en todas las pantallas; así se ve como una sola app.

| Tema | Celular (< 768) | Tablet (768–1023) | PC (≥ 1024) | Grande (≥ 1536) |
|---|---|---|---|---|
| Margen de la página | 12 px (`px-3`) | 20 px | 24–32 px | contenido con ancho máximo (`max-w-screen-2xl mx-auto`), no estirado de punta a punta |
| Tarjeta dentro de tarjeta | **no**: una sola capa de borde | igual | igual | igual |
| Relleno de tarjeta | 12–16 px | 16 px | 16–20 px | 20 px |
| Separación entre bloques | 12 px (`gap-3`) | 16 px | 16–24 px | 24 px |
| Números de cabecera (KPI) | **2 por fila** (`grid-cols-2`); el tercero ocupa las dos | 3 en fila | 3–4 en fila | igual |
| Botones de acción de la cabecera | 1 principal + los demás en fila con scroll horizontal o en un menú «Más» | en fila | en fila | en fila |
| Pestañas | una sola fila con scroll horizontal (nunca 3 renglones) | una fila | una fila | una fila |
| Listas | una fila por elemento con columnas fijas (punto 30) | 1 columna | 1 o 2 columnas **con columnas alineadas** | 2–3 columnas |

- Botones y enlaces: **44 px de alto en celular** (`min-h-11`), pueden bajar a 36–40 px en PC.
- Texto: nada menor a 12 px. Montos con `tabular` y alineados a la derecha.
- Lo que no cabe se **corta con `truncate`** y se ve completo en el detalle, nunca se parte una palabra en
  dos renglones. Números de documento, horas y montos con `whitespace-nowrap`.

## 28. Cabecera de cada pantalla más compacta (ALTO)

- **Archivo:** `src/components/erp/CabeceraPantalla.tsx` (y quien la use, si hace falta).
- En celular hoy la cabecera de /caja ocupa casi toda la pantalla: título, «Ir a vender», tres números
  apilados y una línea divisoria.
- **Hacé:**
  - números en `grid-cols-2` en celular (el tercero a lo ancho), más bajos (relleno 12 px, número `text-lg`);
  - la acción principal a la derecha del título cuando quepa (≥ 400 px); si no, debajo y **a lo ancho**;
  - quitá el borde doble: la cabecera no va dentro de otra tarjeta con márgenes extra.
- **Listo cuando** en /caja a 375 px se ven el título, los números y las pestañas sin hacer scroll.

## 29. Pestañas y barras de botones en una sola fila (ALTO)

- **Archivos:** `caja/turno/BarraPestanasCaja.tsx`, la barra de «Cobrar abono · Gestión de efectivo · Cerrar
  caja» (`caja/turno/ContenidoTurno.tsx`, solo las clases) y la barra de /productos (Editar, Categorías,
  Etiquetas, Combos, Nuevo producto).
- Hoy en celular las pestañas de Caja ocupan 3 renglones y los botones de Productos otros 3.
- **Hacé:** una fila con scroll horizontal (`overflow-x-auto`, sin barra visible, con `snap-x`) y la pestaña
  activa siempre a la vista (`scrollIntoView` al cambiar). En /productos, «Nuevo producto» queda como botón
  principal y los otros cuatro van en la fila con scroll.
- **Teclado en PC:** ← → entre pestañas, como ya lo hace `Segmentado.tsx`; no lo rompas.

## 30. Filas de ventas: un solo orden en todos los tamaños (ALTO)

- **Archivos:** `caja/turno/ListaVentasTurno.tsx` y `caja/turno/ListaVentasHistorial.tsx`.
- **El orden es siempre el mismo**, de izquierda a derecha y de arriba abajo:

  ```
  Celular (una fila = dos renglones):
  ┌───────────────────────────────────────────────┐
  │ V-000024 · 6:38 p. m.               Q528.00   │
  │ Cliente de prueba EVI · Efectivo   [🖨] [⊘]    │
  └───────────────────────────────────────────────┘

  PC (columnas fijas, iguales en todas las filas):
  │ Número   │ Hora     │ Cliente · forma de pago        │   Monto │ Ticket │ Anular │
  ```

- **Celular:**
  - renglón 1: número y hora a la izquierda (`whitespace-nowrap`), monto a la derecha;
  - renglón 2: cliente y forma de pago (`truncate`, un renglón), y los botones a la derecha;
  - los botones en celular son **solo ícono** de 44 × 44 px con `aria-label` («Ver ticket de V-000024»,
    «Anular V-000024»); «Anular» dorado, como ya está.
- **PC (≥ 1024):** usá **`grid` con columnas fijas** (por ejemplo `grid-cols-[7rem_5.5rem_1fr_7rem_auto_auto]`)
  para que el monto y los botones caigan en la misma línea vertical en todas las filas.
  - Si una venta está anulada o no se puede anular, **dejá el espacio vacío** del botón «Anular» (un
    `<span>` del mismo ancho, `aria-hidden`) para que no se corra nada.
  - La etiqueta «Anulada» va junto al número, y el número y el monto tachados, como hoy.
- **Pantalla grande:** a dos columnas está bien, pero las dos columnas con las mismas medidas.
- **Listo cuando** a 320, 375, 768, 1024, 1280 y 1920 px ningún número se parte, el monto nunca toca la hora
  y los montos quedan alineados entre filas.

## 31. Ticket en pantalla (HojaTicketVenta) ordenado (MEDIO)

- **Archivo:** `caja/turno/HojaTicketVenta.tsx` (no toques `lib/ticketImpresion.ts`: es lo que sale en papel).
- En la hoja, el ticket de 80 mm se ve angosto y con los renglones desordenados en celular.
- **Hacé:** el ticket centrado con su ancho de papel; cada renglón de producto en dos líneas (nombre arriba;
  cantidad × precio a la izquierda y total a la derecha abajo); los totales alineados a la derecha; los
  botones «Imprimir» y «Cerrar» fijos abajo de la hoja.
- Revisá también la vista de imprimir (Ctrl P): no debe cambiar.

## 32. Pantallas con espacio perdido en celular (MEDIO)

Pasá la regla de diseño de arriba por estas pantallas. Lo que vio el dueño:

| Pantalla | Qué pasa hoy en celular | Qué hacer |
|---|---|---|
| `/panel` (`PanelInicio.tsx`) | Cada acceso es una tarjeta enorme a todo el ancho: se ven 3 y medio | Cuadrícula de **2 columnas** con tarjetas bajas (ícono + nombre + ayuda en 2 renglones con `line-clamp-2`) |
| `/productos` (`TarjetaProducto.tsx`, `FilaProducto.tsx`) | Los precios se apilan en dos filas de pastillas; los filtros se cortan | Precios en una fila con scroll o «Desde Q10.00 · 4 precios»; filtros en una fila con scroll |
| `/compras/por-pagar` (`ListaPorPagar.tsx`) | El tercer número queda solo en otra fila; tarjeta muy alta | Punto 28 para los números; en la tarjeta, «Ver cuenta» y «Pagar» en una fila más baja |
| `/clientes` | El nombre se parte en dos renglones | `truncate` en el nombre |
| `/caja` «Fondo inicial / Efectivo» | Dos cajas grandes para dos números | Una sola franja con los dos números |

Recorré además **todas** las rutas de `src/app/(erp)/` (también `/inventario`, `/compras`, `/vender`,
`/pendientes`, `/miembros`, `/reportes-erp`) y aplicá lo mismo donde veas el mismo problema. Anotá cada
pantalla que cambiaste.

## 33. Pantalla grande (MEDIO)

- A 1920 y 2560 px las tarjetas se estiran de punta a punta y las filas quedan con huecos enormes entre el
  nombre y el monto.
- **Hacé:** ancho máximo del contenido en `MarcoErp.tsx` (por ejemplo `max-w-screen-2xl`) y listas a 2–3
  columnas solo donde tenga sentido (ventas, productos). Tablas, no: que no pasen de un ancho cómodo.

## 34. Pruebas de estrés en pantalla (obligatorio)

No basta con verlo bonito con los datos de prueba. Probá **cada pantalla de `src/app/(erp)/`** así:

1. **Tamaños** (DevTools → dispositivo):

   | Tipo | Anchos |
   |---|---|
   | Celular chico / normal / grande | 320, 360, 375, 414 |
   | Celular acostado | 812 × 375 |
   | Tablet | 768, 820, 1024 × 768 acostada |
   | PC | 1280, 1440 |
   | Grande | 1920, 2560 |

2. **Datos largos, sin guardar nada:** en la consola del navegador cambiá el texto en pantalla (por ejemplo
   `document.querySelectorAll('li p')` y poné nombres de 60 letras, montos de `Q1,234,567.89` y números
   `V-001234567`). Es solo en tu navegador; **no** cambies datos en Supabase.
3. **Muchas filas:** duplicá en la consola una fila 50 veces (`cloneNode`) y revisá el scroll, la barra de
   abajo y que el pie fijo no tape la última fila.
4. **Letra grande:** zoom del navegador al 200 % en 1280 px (equivale a un celular) y letra del sistema
   grande. Nada se monta ni se sale.
5. **Claro y oscuro** en cada tamaño de celular y PC.
6. **Teclado en PC:** Tab recorre todo en orden, se ve el foco, Esc cierra hojas, ← → en pestañas.
7. **Medí en cada pantalla y tamaño** (pegalo en la consola):

   ```js
   ({ scrollX: document.documentElement.scrollWidth > innerWidth,
      chicos: [...document.querySelectorAll('button,a')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length,
      letraChica: [...document.querySelectorAll('body *')].filter(e => e.childNodes[0]?.nodeType === 3 && parseFloat(getComputedStyle(e).fontSize) < 12).length })
   ```

   En celular los tres tienen que dar `false`, `0` y `0`. En PC, `chicos` puede no ser 0.

## 35. Informe (obligatorio)

- Capturas en `docs/capturas/ronda6/`, **antes y después**, de: /caja (turno y registro), /panel, /productos,
  /compras/por-pagar y la hoja del ticket, a 375, 768, 1280 y 1920 px.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«12. Celular compacto y pruebas de estrés — sexta ronda»**:
  - por punto: archivos, qué hiciste y en qué tamaños lo probaste;
  - **la tabla de estrés**: pantalla × tamaño con ✅ o lo que falló (y si lo arreglaste);
  - «Pendientes para Claude» (lo que necesita lógica o datos);
  - lo que no viste en pantalla, dicho así: «no lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Séptima ronda (Aty) — tablet cómoda, detalles de la revisión y menú según el rol

Fecha: 12-dic-2026. Desde ahora a Antigravity le decimos **Aty**.

Claude revisó la sexta ronda y la §13: **quedaron bien** y están en el PR
[kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10) (commit `a2f9180`). El dueño aprobó el flujo nuevo del
abono y eligió **«Crédito» en toda la app** (nunca «fiado» ni «fiar» en lo que se ve).

**No deshagas** lo que Claude cambió encima de tu trabajo:
- `ListaVentasTurno.tsx`: la fila desplegable es un `button` con `lg:grid-cols-subgrid` y `span` adentro (antes
  `lg:contents` con `div`, que pierde el foco del teclado). No vuelvas a `contents` ni metas `div` en un botón.
- `FilaProducto.tsx` → `Precios`: el `min-w-0` evita que el último precio se salga de la tarjeta a 375 px.
- `HojaAbono.tsx` guarda `debeAntes`; `ConfirmacionAbono.tsx` calcula el saldo en centavos. No los cambies.
- `PantallaCuentaCliente.tsx`: «Crédito disponible» (no «Disponible de Q…»).
- `HojaRevisionTransferencia.tsx` partida en `PieRevision`; `RevisionEnLinea.tsx` se borró a propósito.
- Menú según el rol (nuevo): `lib/accesoErp.ts`, `hooks/useAccesoErp.ts` y `gruposVisibles` en
  `gruposNavErp.ts` deciden qué ve cada rol en la barra, «Más», la barra de abajo, el Panel, el «+» y el
  buscador. Es lógica de permisos: **no la toques**.

## Reglas de esta ronda (además de «Antes de empezar»)

- **Solo diseño**, como en la sexta ronda: `src/components/` y `src/app/(erp)/` (JSX y clases). Funciones puras
  nuevas, solo en archivos **nuevos** de `src/lib/`.
- **No toques:** `supabase/`, `src/services/`, `src/hooks/`, `src/app/api/`, `lib/accesoErp.ts`, los textos de
  «Crédito», y los archivos de las ideas de Alegra que siguen sin commit (`FranjaNumeros.tsx`,
  `lib/cifrasDetalle.ts`, `caja/turno/HojaDetalleVenta.tsx`, `precios/FichaProducto.tsx`,
  `productos/AsistenteProducto.tsx`, `BarraAccionesPaso.tsx`, `app/(erp)/productos/nuevo/page.tsx`,
  `hooks/useFormaProducto.ts`, `hooks/useNuevoProducto.ts`). Si alguno se ve mal, anotalo.
- **No cambies textos, permisos ni lo que hace un botón.** No crees datos: no vendas, no cobres, no abones, no
  anules, no confirmes transferencias.
- Las mismas reglas de diseño de la sexta ronda (tabla de márgenes, 44 px, 12 px, `tabular`, `truncate`).
- Capas, cabecera obligatoria, 200 líneas por archivo, 40 por función, sin `style`, sin hex, voseo,
  `Q1,250.00`. `npm run lint` y `npx tsc --noEmit` en verde.

## 36. Tablet: botones de 44 px (ALTO)

- La tablet se usa con el dedo, pero hoy los botones bajan a 32–40 px desde 768 px. Medido por Claude:
  /productos (Nuevo producto, Editar, Categorías, Etiquetas, Combos 40 px; filtros 36 px; Lista y Cuadrícula
  32 px), /inventario (Ajuste, Merma, Traslado, Inventario inicial 40 px; Lista 32 px), /vender (Consumidor
  final, Elegir cliente, + NIT 36 px; Cobrar 40 px), /clientes/[id] (Abonar, Datos, Crédito 40 px),
  /compras/por-pagar (Pagar 40 px).
- **Hacé:** que bajen de tamaño recién en **`lg` (1024 px)**, no en `md`. Empezá por `components/ui/Button.tsx`
  (`md:h-10` → `lg:h-10`) y `SelectorVista.tsx`; después revisá los botones propios de esas pantallas.
- **Listo cuando** el script del punto 34 da `chicos: 0` a 768 y 820 px en esas cinco pantallas (sin contar la
  barra lateral, que en tablet no se ve).

## 37. Pestañas de Caja en tablet (MEDIO)

- A 768 px la fila de pestañas mide 863 px: «Cuentas y bancos» queda afuera **sin ninguna pista** de que hay más.
- **Hacé** una de dos, la que se vea más limpia: que quepan las cinco desde `md` (texto `text-sm`, menos relleno),
  o un degradado suave en el borde derecho (`after:` con `from-transparent to-light`, el color de fondo de `tokens.ts`; sin hex) mientras haya
  más a la derecha. La pestaña activa siempre a la vista.
- Revisá lo mismo en las pestañas de /productos (Medicamento, Servicio, Archivados se cortan en 375 px).

## 38. Productos en PC y pantalla grande (MEDIO)

- A 1920 px cada fila es un botón de 1512 px: el nombre en x=380 y la categoría en x=849, con ~470 px vacíos, y
  los precios lejos del nombre. A 1280 px el SKU se corta («P-00000…»).
- **Hacé:** columnas con ancho fijo o tope (`grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]` o parecido) y la lista
  con ancho máximo en pantalla grande, o dos columnas desde `2xl`. El SKU completo con `whitespace-nowrap`
  (corto como es, cabe); si algo se corta, que sea la categoría.
- **No toques** `Precios` más allá de las clases de su contenedor (ver «No deshagas»).

## 39. Detalles que encontró la revisión (BAJO)

1. **Panel (`PanelInicio.tsx`):** ahora cada rol ve **otra cantidad de tarjetas** (de 4 a 9). A 1280 px con 9
   queda «Reportes» sola en la última fila. Que la grilla se vea pareja con 4, 5, 6, 7, 8 y 9 tarjetas
   (probalo borrando `li` en la consola; no cambies `PanelInicio` más allá de las clases).
2. **/pendientes, 375:** «· A crédito: Q8.00» se parte en dos renglones → `whitespace-nowrap` en cada dato.
3. **/caja → Registro de ventas, 375:** «Cliente · forma de pago» se corta y se pierde la forma de pago. Ponela
   en su propia línea o como etiqueta corta.
4. **/caja → resumen del turno, 375:** la grilla queda irregular («Transferencia Q200.00» sola) y «Gestión de
   efectivo» ocupa dos renglones.
5. **Oscuro:** la venta anulada (texto y monto tachado) casi no se lee; «Remanente de crédito» en
   `ResumenIva.tsx` sale claro. Medí el contraste (mínimo 4.5:1 para texto normal).
6. Tus propios pendientes de la §13: `truncate` en /clientes a 1280 y la transición al cambiar de tema.

## 40. Menú con pocas entradas (MEDIO)

- Con el menú según el rol, un bodeguero ve la barra de abajo **sin Vender ni Caja** (Panel, Productos, Más) y
  un contador ve pocos grupos en la barra lateral. Vos entrás como Dueño (ve todo), así que **simulalo en la
  consola**: borrá enlaces de `nav[aria-label="Módulos"]` hasta dejar 3 y revisá que la barra de abajo reparta
  bien el ancho, que «Más» se vea ordenado con 2–3 grupos y que la barra lateral no deje huecos raros.
- Si algo se ve mal, arreglalo **solo con clases** en `NavInferiorErp.tsx`, `HojaMasErp.tsx` o `BarraErp.tsx`
  (no cambies los `useAccesoErp` ni `gruposVisibles`).

## 41. Pruebas e informe (obligatorio)

- Las mismas pruebas de estrés del punto 34 en las pantallas que tocaste, más /caja, /productos y /vender a 768
  y 820 px.
- Capturas **antes y después** en `docs/capturas/ronda7/`.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«14. Tablet cómoda y detalles — séptima ronda (Aty)»**: por punto,
  archivos, qué hiciste y en qué tamaños lo probaste; la tabla pantalla × tamaño; «Pendientes para Claude»; y lo
  que no viste en pantalla, dicho así: «no lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Octava ronda (Aty) — las pantallas que faltaban, estados de carga/vacío/error, teclado e impresión

Fecha: 14-dic-2026. Claude revisó la séptima ronda: **quedó bien** y está en el PR
[kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10) (commit `c7d4d25`).

**No deshagas** lo que Claude cambió encima de tu trabajo:
- `hooks/useDesbordeDerecho.ts` es ahora el **único** código de la pista «hay más a la derecha» (con
  `ResizeObserver`). Lo usan `BarraPestanasCaja.tsx` y `FiltrosProductos.tsx`. Si otra fila con scroll necesita
  la pista, **reusá ese hook**; no escribas otro.
- En ~23 archivos las alturas pasaron de `md:` a `lg:` (botones de 44 px hasta PC). No vuelvas a `md:h-*`,
  `md:min-h-*` ni `md:size-*` en nada que se toque.
- `ResumenTurno.tsx`: los fondos menta y dorado son sólidos (sin `/75`): con `gap-px bg-line` lo translúcido se
  veía gris.
- `SelectorCategoria.tsx`: `min-h-11 … lg:min-h-0`.
- Siguen en pie los «No deshagas» de la séptima ronda (subgrid en `ListaVentasTurno`, `min-w-0` en `Precios`,
  `HojaAbono`, menú según el rol).

Hasta ahora las rondas 6 y 7 revisaron sobre todo Caja, Panel, Productos, Vender, Clientes, Por pagar,
Inventario y Pendientes. **Esta ronda va por el resto de la app** y por lo que pide AGENTS.md y nunca se midió
pantalla por pantalla: estados de carga, vacío y error, teclado en PC e impresión.

## Reglas de esta ronda (además de «Antes de empezar»)

- **Solo diseño**, como siempre: `src/components/` y `src/app/(erp)/` (JSX y clases). Funciones puras nuevas,
  solo en archivos **nuevos** de `src/lib/`.
- **No toques:** `supabase/`, `src/services/`, `src/hooks/` (salvo **usar** `useDesbordeDerecho`), `src/app/api/`,
  `lib/accesoErp.ts`, los textos de «Crédito», y las ideas de Alegra que siguen sin commit
  (`FranjaNumeros.tsx`, `lib/cifrasDetalle.ts`, `caja/turno/HojaDetalleVenta.tsx`, `precios/FichaProducto.tsx`,
  `productos/AsistenteProducto.tsx`, `BarraAccionesPaso.tsx`, `app/(erp)/productos/nuevo/page.tsx`,
  `hooks/useFormaProducto.ts`, `hooks/useNuevoProducto.ts`). **Las pantallas `/productos/nuevo` y
  `/productos/[id]` quedan fuera de esta ronda**: si ves algo, anotalo y no lo arregles.
- **No cambies textos, permisos ni lo que hace un botón.** Si para arreglar algo hace falta cambiar lógica
  (un estado de error que no existe, una tecla que no responde), **no lo inventes: anotalo para Claude**.
- **No crees datos.** No vendas, no cobres, no abones, no pagues, no anules, no recibas mercadería, no guardes
  facturas, pedidos, ajustes, miembros ni precios. Podés abrir formularios y hojas y cerrarlos sin guardar.
- Las reglas de diseño de la sexta ronda (márgenes, 44 px hasta `lg`, 12 px, `tabular`, `truncate`,
  `whitespace-nowrap` en números). Capas, cabecera obligatoria, 200 líneas por archivo, 40 por función, sin
  `style`, sin hex, voseo, `Q1,250.00`. `npm run lint` y `npx tsc --noEmit` en verde.

## 42. Recorrido de las pantallas que faltaban (ALTO)

Pasá **cada una** por la tabla de diseño de la sexta ronda y por el script de medida del punto 34, a **375, 768
y 1280 px**, en claro y en oscuro:

| Módulo | Pantallas |
|---|---|
| Caja | `/caja/cuentas` |
| Compras | `/compras`, `/compras/facturas`, `/compras/facturas/nueva`, `/compras/pedidos`, `/compras/pedidos/nuevo`, `/compras/recibir`, `/compras/proveedores`, `/compras/por-pagar/[id]` |
| Inventario | `/inventario/[id]` (Kardex), `/inventario/movimiento`, `/inventario/inicial`, `/inventario/lotes-pendientes` |
| Catálogo | `/productos/categorias`, `/productos/combos`, `/productos/etiquetas`, `/productos/listas` |
| Otros | `/miembros`, `/reportes-erp` |

- Arreglá con clases lo que choque: tarjetas dentro de tarjetas, botones apilados en tres filas, tablas que se
  salen del ancho, montos que se parten, formularios de un solo campo por fila en PC que podrían ir de a dos.
- En los **formularios largos** (factura nueva, pedido nuevo, recibir, inventario inicial, movimiento): el
  botón de guardar siempre a la vista (pie fijo en celular, como en Vender) y que el teclado del celular no lo
  tape. Los campos de número con `inputMode="decimal"` donde ya exista el campo; si falta, anotalo.
- **Listo cuando** cada pantalla da `scrollX: false`, `chicos: 0` (en celular y tablet) y `letraChica: 0`.

## 43. Carga, vacío y error en cada pantalla (ALTO)

AGENTS.md pide que toda pantalla tenga estado de carga, vacío y error. Revisalo en **todas** las pantallas de
`src/app/(erp)/` (las de las rondas pasadas también), sin crear ni borrar datos:

- **Carga:** DevTools → Network → «Slow 3G» y recargá. Se tiene que ver un esqueleto (`EsqueletoLista`) o un
  aviso, nunca la pantalla en blanco ni un salto brusco cuando llegan los datos.
- **Vacío:** buscá una palabra que no existe («zzzz») en las pantallas con buscador o filtro. El mensaje vacío
  dice qué hacer (voseo) y no queda una tarjeta vacía con bordes.
- **Error:** DevTools → Network → «Offline» y recargá o cambiá de pestaña. Debe salir `EstadoErp` (o el aviso de
  la pantalla) con «Reintentar»; volvé a «No throttling» y tocá «Reintentar»: tiene que cargar.
- Si una pantalla **no tiene** alguno de los tres estados, **no lo inventes**: anotalo para Claude con la ruta.
- Que los tres estados se vean **parejos** en toda la app: mismo componente, mismo ícono y mismo espaciado.
  Esto sí lo podés arreglar con clases.

## 44. Teclado en PC (MEDIO)

Con 1280 px y **sin mouse**, en las pantallas del punto 42 y en Vender, Caja y Clientes:

- Tab recorre todo en orden lógico (de arriba abajo, de izquierda a derecha) y **siempre se ve el foco** (anillo
  `focus-visible:ring-2`). Arreglá con clases los elementos sin foco visible.
- Esc cierra hojas y menús y el foco vuelve al botón que los abrió.
- Enter envía los formularios; ← → en pestañas y segmentados; ↑ ↓ en listas que ya lo usan
  (`useFocoConFlechas`).
- Ctrl K abre el buscador desde cualquier pantalla.
- Lo que no responda al teclado **anotalo para Claude** (es lógica, no clases).

## 45. Impresión (MEDIO)

- **Etiquetas** (`/productos/etiquetas`): vista previa de impresión del navegador (Ctrl P, sin imprimir de
  verdad): solo salen las etiquetas, sin barra lateral, cabecera ni botones (`print:hidden`), y no se cortan
  entre páginas (`break-inside-avoid`).
- **Ticket de 80 mm** (`vender/Ticket80mm.tsx`): abrí la hoja del ticket de una venta **ya hecha** desde Caja
  → Registro de ventas y mirá la vista previa. Ancho de 80 mm, montos alineados, nada cortado. No vendas para
  probarlo.
- **Reportes** (`/reportes-erp`): la vista previa sale limpia, con el encabezado del reporte.

## 46. Detalles pendientes de la séptima ronda (BAJO)

1. **`/productos` a 1920 px:** la lista (`max-w-6xl`) queda pegada a la izquierda con ~456 px vacíos, mientras
   el buscador y la cabecera ocupan todo el ancho. Que la lista y sus filtros queden con el **mismo ancho** y
   alineados.
2. **`/pendientes` a 375 px:** el «·» que separa los datos queda suelto al inicio de un renglón. Que nunca pase:
   en celular, un dato por renglón o en grilla de dos; los «·» solo en una sola fila de PC.
3. **`/caja` → Registro de ventas a 375 px:** en la fila de filtros hay un chip negro cortado («Tod…») junto a
   «Mes». Si es la fila de filtros con scroll, que use la pista de `useDesbordeDerecho` y que el elegido se vea
   completo.
4. **`ListaVentasHistorial.tsx`:** la forma de pago está dos veces en el código (`hidden lg:inline` y
   `lg:hidden`). Dejá **un solo** elemento que cambie de lugar con clases (`order`, `flex-wrap` o `col-span`).

## 47. Pruebas de estrés que quedaron sin hacer (obligatorio)

En la séptima ronda no se hicieron. Esta vez van:
- Los anchos que faltaron: **320, 360, 414, 812 × 375 (celular acostado), 1024 × 768, 1440 y 2560**, en las
  pantallas del punto 42 y en Caja, Panel, Productos y Vender.
- **Datos largos** desde la consola (nombres de 60 letras, `Q1,234,567.89`, `V-001234567`), **50 filas**
  clonadas y **zoom 200 %** a 1280 px. Es solo en tu navegador; no cambies datos en Supabase.
- **Panel** con 4, 5, 6, 7 y 8 tarjetas (borrá `li` en la consola) y **menú con pocas entradas** (borrá enlaces de
  `nav[aria-label="Módulos"]` hasta dejar 3): barra lateral, barra de abajo y «Más».

## 48. Informe (obligatorio)

- Capturas **antes y después** en `docs/capturas/ronda8/` (nombre: `pantalla-ancho-tema-antes|despues.png`).
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«15. Pantallas que faltaban, estados, teclado e impresión —
  octava ronda (Aty)»**:
  - por punto: archivos, qué hiciste y en qué tamaños lo probaste;
  - **tabla de estados**: pantalla × (carga / vacío / error) con ✅, «falta» o «se ve distinto»;
  - **tabla de estrés**: pantalla × ancho con ✅ o lo que falló (y si lo arreglaste);
  - «Pendientes para Claude» (estados que faltan, teclas que no responden, campos sin `inputMode`);
  - lo que no viste en pantalla, dicho así: «no lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Novena ronda (Aty) — comprobar en pantalla lo que quedó a ciegas

Fecha: 15-dic-2026. Claude revisó la octava ronda: **quedó bien** y está en el PR
[kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10) (commit `e4e0f67`). Haiku recorrió las 25 pantallas a
375, 768 y 1280 px (también en oscuro) y no encontró ninguna rota.

Pero en la octava **no pudiste ver nada en el navegador**: no hay capturas del «después» y las pruebas de estrés
quedan pendientes desde la séptima ronda. **Esta ronda es sobre todo de comprobar**, con pocos cambios.

**No deshagas** lo que Claude cambió encima de tu trabajo:
- `components/ui/Input.tsx`: el contenedor mide `h-11 … lg:h-10` y el `<input>` lleva `self-stretch` (el toque
  cae en todo el alto). No vuelvas a `h-10`.
- Fondos condicionales con **ternario**, nunca pisando una clase con otra: `cn()` del proyecto **no** resuelve
  conflictos de Tailwind (`bg-surface` + `bg-light` gana el que el CSS genere después, no el último escrito).
  Escribí `x ? 'bg-light text-muted' : 'bg-surface'`.
- `RegistrarCompra.tsx`: se quitó la barra fija de abajo porque repetía el botón de guardar de `Cierre`.
- `globals.css`: el tema oscuro va dentro de `@media screen`; al imprimir siempre salen los colores claros. No
  agregues `print:text-black` por componente: ya no hace falta.
- `PanelVentasCaja.tsx`: el chip elegido se acomoda con `scrollLeft` (solo mueve la fila); no uses
  `scrollIntoView` en filas con scroll lateral, porque mueve toda la página.
- Lógica nueva de Claude (no la cambies): `EstadoErp` con `onReintentar` («Reintentar» en 14 pantallas),
  `Segmentado` con ← → y `tabIndex` de grupo de radios, `BuscadorProducto` con ↑ ↓ Enter Esc y roles de
  `combobox`.

## Reglas de esta ronda (además de «Antes de empezar»)

- **Si el navegador no funciona, pará y avisale al dueño.** No hagas cambios de diseño que no podés ver. Esta
  vez «no lo vi en pantalla» no alcanza.
- **Solo diseño**: `src/components/` y `src/app/(erp)/` (JSX y clases). Funciones puras nuevas, solo en archivos
  **nuevos** de `src/lib/`.
- **No toques:** `supabase/`, `src/services/`, `src/hooks/` (podés **usar** `useDesbordeDerecho`), `src/app/api/`,
  `lib/accesoErp.ts`, `lib/cn.ts`, los textos de «Crédito», ni las ideas de Alegra que siguen sin commit
  (`FranjaNumeros.tsx`, `lib/cifrasDetalle.ts`, `caja/turno/HojaDetalleVenta.tsx`, `precios/FichaProducto.tsx`,
  `productos/AsistenteProducto.tsx`, `BarraAccionesPaso.tsx`, `app/(erp)/productos/nuevo/page.tsx`,
  `hooks/useFormaProducto.ts`, `hooks/useNuevoProducto.ts`). `/productos/nuevo` y `/productos/[id]` siguen
  fuera. **Ya se sabe** que «Atrás / Seguir» de `BarraAccionesPaso` miden 40 px en tablet; no lo reportes.
- **No cambies textos, permisos ni lo que hace un botón.** Lo que necesite lógica, anotalo para Claude.
- **No crees datos.** No vendas, no cobres, no abones, no pagues, no anules, no recibas, no guardes. En los
  asistentes podés **avanzar pasos** llenando campos, pero **nunca toques el botón final** (Guardar, Registrar,
  Confirmar, Pagar) y salí con «Cancelar» o Esc.
- Las reglas de diseño de la sexta ronda. Capas, cabecera obligatoria, 200 líneas por archivo, 40 por función,
  sin `style`, sin hex, voseo, `Q1,250.00`. `npm run lint` y `npx tsc --noEmit` en verde.

## Estado al 15-dic (revisión de Claude) — **ya terminada y revisada, ver la décima ronda**

- **Hecho:** punto 49 (las 73 capturas del «después» en `docs/capturas/ronda8/`, completas) y una parte del 50
  (10 capturas en `docs/capturas/ronda9/`: Caja, Productos y Panel a 320/360/414, Caja y Vender a 812 × 375).
- **Sin hacer:** el resto del 50 y los puntos 51 a 56. **No hay informe** (§16) ni cambios de código.
- **Lo que muestran tus capturas (arreglalo dentro del punto 50):**
  1. **Vender con el celular acostado (812 × 375), MEDIO:** la barra del carrito («Q0.00 · Cobrar») flota justo
     debajo del buscador y tapa la zona de productos: entre la cabecera, el cliente, el buscador, la barra del
     carrito y la barra de abajo no queda lugar para vender. En pantallas bajas (`max-height` chico, por ejemplo
     con la variante `[@media(max-height:480px)]:`), compactá cabecera y cliente o hacé que la barra del carrito
     no flote encima del contenido. Probalo también a 667 × 375.
  2. **Productos a 320 px, BAJO:** el selector «Todas las categorías» se parte en dos renglones y la fila
     Editar / Categorías / Etiquetas se corta sin pista de que hay más (usá `useDesbordeDerecho`).
  3. **Caja a 320 px, BAJO:** «vendido en el turno» se corta («vendido en el…»).
  4. `ronda9-vender-320-claro-estr.png` salió con «Cargando…»: esperá a que cargue antes de capturar.

## 49. Capturas del «después» de la octava ronda (ALTO)

- Antes de cambiar nada, sacá las capturas que faltaron en `docs/capturas/ronda8/` (hoy hay 1): las pantallas
  del punto 42 a 375 y 1280 px, en claro, y 375 en oscuro. Nombre: `pantalla-ancho-tema-despues.png`.
- Si al verlas algo se ve mal, arreglalo con clases y sacá la captura de nuevo.

## 50. Pruebas de estrés pendientes desde la séptima ronda (ALTO)

Las mismas del punto 47, **hechas de verdad** y con medida, en Caja, Panel, Productos, Vender, Clientes,
Compras (facturas, pedidos, por pagar), Inventario y Pendientes:

1. Anchos **320, 360, 414, 812 × 375, 1024 × 768, 1440 y 2560**.
2. **Datos largos** desde la consola: nombres de 60 letras, `Q1,234,567.89`, `V-001234567` (solo en tu
   navegador).
3. **50 filas** clonadas: el scroll anda, nada fijo tapa la última fila.
4. **Zoom 200 %** a 1280 px.
5. **Panel** con 4, 5, 6, 7 y 8 tarjetas (borrá `li` en la consola) y **menú con 3 entradas** (borrá enlaces de
   `nav[aria-label="Módulos"]`): barra lateral, barra de abajo y «Más».
6. El script de medida del punto 34 en cada combinación. En celular y tablet: `false`, `0`, `0`.

## 51. Asistentes completos, sin guardar (MEDIO)

Hasta ahora solo se vio el **primer paso** de los asistentes. Recorré **todos los pasos** a 375 y 1280 px,
llenando lo necesario y **sin tocar el botón final**:

| Asistente | Ruta |
|---|---|
| Recibir mercadería | `/compras/recibir` |
| Factura de compra | `/compras/facturas/nueva` |
| Pedido a proveedor | `/compras/pedidos/nuevo` |
| Movimiento de inventario | `/inventario/movimiento` |
| Inventario inicial | `/inventario/inicial` (agregá 3 productos y no confirmes) |
| Pago a proveedor | `/compras/por-pagar/<id>` → «Pagar» (hasta la revisión, sin pagar) |
| Combo | `/productos/combos` → editar uno (sin guardar) |

- En cada paso: el botón de seguir a la vista, nada fijo tapa el último campo, y con el **teclado del celular
  abierto** (812 × 375 acostado es lo más justo) se puede llegar al botón.
- Campos de número: que muestren el teclado numérico (`inputMode="decimal"`). Si falta, anotalo para Claude.

## 52. Orden de Tab y cosas ocultas que reciben foco (MEDIO)

- La revisión vio que en `/miembros`, a 1280 px, **Tab cayó en un botón oculto «Crear»**. Buscá en todas las
  pantallas los elementos que **no se ven pero reciben foco** (con `hidden` a medias, `opacity-0`, fuera de
  pantalla o detrás de una hoja abierta). Con una hoja abierta, Tab no debe salir de la hoja.
- Si se arregla con clases (`invisible` en lugar de `opacity-0`, `hidden` en el contenedor correcto), arreglalo.
  Si necesita lógica (atrapar el foco, `inert`), **anotalo para Claude** con la ruta y los pasos para repetirlo.

## 53. Tema oscuro en tablet y PC, con contraste medido (MEDIO)

- Hasta ahora el oscuro se revisó sobre todo a 375 px. Pasá **todas** las pantallas del ERP a 768 y 1280 px en
  oscuro.
- **Medí el contraste** (DevTools → inspector de color, o la extensión que tengas) de estos pares, en claro y en
  oscuro, y anotalos en una tabla: `text-muted` sobre `bg-surface` y sobre `bg-light`; `text-gold-ink` sobre
  `bg-gold-soft`; `text-mint-ink` sobre `bg-mint-soft`; `text-muted-faint` (placeholders); texto de las
  pestañas sin elegir. Mínimo **4.5 : 1** para texto normal y **3 : 1** para texto grande o íconos.
- Si un par no llega, **no cambies los colores de `tokens.ts` ni de `globals.css`**: anotalo para Claude con la
  medida. Sí podés cambiar qué color usa un componente.

## 54. Impresión vista de verdad (MEDIO)

Con la vista previa del navegador (Ctrl P, **sin imprimir**), en tema claro **y** oscuro:
- `/productos/etiquetas` con 3 productos en la cola (agregarlos a la cola no guarda nada);
- el ticket de 80 mm de una venta ya hecha (Caja → Registro de ventas → abrir la venta → ticket);
- `/reportes-erp` y el estado de cuenta de un proveedor (`/compras/por-pagar/<id>`).
- Que no salga la barra lateral, la de abajo ni botones; que nada se corte entre páginas; que con el tema
  oscuro salga igual que en claro. Captura de cada vista previa en `docs/capturas/ronda9/`.

## 55. Estados vacíos parejos (BAJO)

- Hay ~30 mensajes de «no hay…» escritos cada uno a su manera (`<p>` gris suelto, tarjeta con borde, con o sin
  ícono). Creá **un** componente `components/erp/VacioErp.tsx` (ícono opcional, texto y acción opcional) con el
  mismo estilo de `EstadoErp`, y usalo donde hoy hay un vacío suelto. **Los textos no cambian**: se pasan tal
  cual como props.
- No toques los vacíos de los archivos de Alegra.

## 56. Informe (obligatorio)

- Capturas en `docs/capturas/ronda8/` (punto 49) y `docs/capturas/ronda9/` (antes y después de lo que cambies,
  y las vistas de impresión).
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«16. Comprobación en pantalla — novena ronda (Aty)»**:
  - por punto: qué probaste, en qué tamaños, qué encontraste y qué arreglaste (archivos);
  - **tabla de estrés**: pantalla × ancho con ✅ o lo que falló;
  - **tabla de contraste**: par de colores × tema con la medida;
  - **tabla de asistentes**: asistente × paso con ✅ o lo que falló;
  - «Pendientes para Claude».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Décima ronda (Aty) — lo que nadie vio todavía, pulido final y una pieza nueva

Fecha: 15-dic-2026. Claude revisó la novena ronda: **quedó bien** y está en el PR
[kcutz45/evi#10](https://github.com/kcutz45/evi/pull/10) (commit `d15d031`). Sonnet comprobó que la migración a
`VacioErp` no perdió ningún texto ni condición; Haiku recorrió Vender, Productos, Caja, combos, transferencias y el
foco de las hojas con la sesión del dueño.

**No deshagas** lo que Claude cambió encima de tu trabajo:
- `PantallaVender.tsx`: la barra de Cobrar **vuelve a ser `sticky`** en todas las alturas. Tu `static` en
  `max-height:580px` también pegaba en PC con ventana baja (laptop con zoom) y el botón Cobrar (F9) se iba con el
  scroll. Con `min-h-0` y `content-start` ya no flota sobre el ticket vacío. **Nunca dejes Cobrar fuera de alcance.**
- `BarraClienteVenta.tsx`: en pantallas bajas solo se esconde la palabra «Cliente»; la marca verde de confirmado
  queda visible.
- `CabeceraPantalla.tsx`: el texto de cada número lleva `line-clamp-2` (sin `truncate`, pero sin crecer sin fin).
- `globals.css`: `--c-muted-faint` es solo para **íconos y separadores** (≥ 3:1). Para texto, incluidos los
  placeholders, usá `muted-soft`. `Input` y `CampoMonto` ya lo hacen.
- `useVentana.ts` (Claude): el foco vuelve al botón que abrió la hoja. Si una hoja tuya no devuelve el foco, anotalo.

## Reglas de esta ronda (las mismas de la novena, más estas)

- **Si el navegador no funciona o no hay sesión, pará y avisale al dueño.** No escribas contraseñas ni PIN.
- Si una prueba **no se puede hacer** con tus herramientas (por ejemplo, la vista previa de impresión), decilo al
  **empezar** la ronda y saltala; no la marques como hecha.
- **Solo diseño** (`src/components/`, `src/app/(erp)/`, archivos nuevos en `src/lib/`). No toques `supabase/`,
  `src/services/`, `src/hooks/`, `src/app/api/`, `lib/accesoErp.ts`, `lib/cn.ts`, `tokens.ts`, `globals.css`, ni las
  ideas de Alegra sin commit (`FranjaNumeros.tsx`, `lib/cifrasDetalle.ts`, `caja/turno/HojaDetalleVenta.tsx`,
  `precios/FichaProducto.tsx`, `productos/AsistenteProducto.tsx`, `BarraAccionesPaso.tsx`,
  `app/(erp)/productos/nuevo/page.tsx`, `hooks/useFormaProducto.ts`, `hooks/useNuevoProducto.ts`).
- **No crees datos**: nada de vender, cobrar, abonar, pagar, anular, recibir ni guardar. En asistentes, nunca el
  botón final.
- Reglas de diseño de siempre: 44 px hasta `lg` (nunca `md:h-*`), texto ≥ 12 px, `cn()` no resuelve conflictos
  (ternario), sin `style`, sin hex, 200 líneas por archivo, 40 por función, cabecera, voseo, `Q1,250.00`.
  `npm run lint` y `npx tsc --noEmit` en verde.

## 57. Lo que quedó sin ver en la novena (ALTO)

1. **Vista previa de impresión** (Ctrl P, **sin imprimir**; o DevTools → Rendering → «Emulate CSS media: print»),
   en claro **y en oscuro**: etiquetas con 3 productos en la cola, ticket de 80 mm de una venta ya hecha,
   `/reportes-erp` y el estado de cuenta de un proveedor. Que no salgan barras ni botones, que nada se corte entre
   páginas y que el oscuro imprima igual que el claro. Capturas en `docs/capturas/ronda10/`.
2. **Estrés con datos inyectados** desde la consola (solo en tu navegador): nombres de 60 letras,
   `Q1,234,567.89`, `V-001234567`, 50 filas, zoom 200 % a 1280, Panel con 4–8 tarjetas y menú con 3 entradas.
   En Caja, Productos, Vender, Clientes, Compras, Inventario y Pendientes.
3. Pantallas que no llegó a ver nadie: **Caja → Registro de ventas** y **/compras/pedidos** (lista y semana), a
   320, 375, 768 y 1280, claro y oscuro.

## 58. Pulido que encontró la revisión (MEDIO)

- **/inventario a 320 px:** las etiquetas de los números se cortan («VALE EL INVENTA…», «BAJOS O AGOTA…»). Que se
  lean completas (dos renglones está bien) sin romper las tarjetas.
- **Vacíos parejos:** en /clientes, /compras/facturas y /compras/proveedores el «no hay…» de búsqueda es una línea
  suelta, mientras que /productos, /inventario y /etiquetas usan ícono + título + texto. Elegí **una** jerarquía por
  caso (vacío de búsqueda vs. todavía no hay nada) y aplicala igual en todas. **Los textos no cambian.**
- **Vender a 320 × 568:** el placeholder «Escaneá o buscá · F2» se corta («Escaneá o busc…»). Buscá una forma de que
  se lea (por ejemplo, ocultar « · F2» en celular, donde no hay teclas F) — **el texto en PC no cambia**.

## 59. Hoja de atajos de teclado — solo el diseño (MEDIO)

Pieza nueva de la idea 11 de Alegra (ver `docs/ERP_PROGRESO.md` §8.2). Hoy Vender usa F2 (buscar), F6, F7, F8, F9
(cobrar) y en todo el ERP Ctrl K (buscador) y flechas; nadie los recuerda.

- Creá `components/erp/HojaAtajos.tsx`: una `Hoja` (de `components/ui`) titulada «Atajos de teclado» que recibe
  por props la lista agrupada (`{ grupo: string; atajos: { teclas: string[]; que: string }[] }[]`) y la pinta con
  cada tecla como un `<kbd>` redondeado (estilo de la marca, claro y oscuro).
- Creá en un archivo **nuevo** `src/lib/atajosErp.ts` la lista (función pura o constante). **Leé el código** para
  saber qué hace cada tecla (`grep -rn "F6\|F7\|F8\|F9\|'F2'" src/components/erp/vender src/hooks`); no inventes
  atajos que no existen. Textos con voseo.
- En celular no tiene sentido (no hay teclado): el diseño debe verse bien a 768 y 1280; a 375 que al menos no se
  rompa.
- **No la conectes** a ninguna tecla ni botón (eso es lógica): dejala lista y anotá en «Pendientes para Claude» dónde
  proponés abrirla («?» o Ctrl / en todo el ERP, y un botón en Vender).

## 60. Prueba con un rol que no es Dueño (MEDIO, con el dueño)

- **Pedile al dueño** que inicie sesión en el navegador con una cuenta de **cajero** (teléfono y PIN). Vos no
  escribas el PIN.
- Revisá: el menú (barra lateral, barra de abajo y «Más») muestra solo lo que el cajero puede usar; el Panel no
  deja huecos raros con menos tarjetas; el botón «+» y el buscador Ctrl K solo ofrecen lo permitido; Caja sin
  totales del turno a la vista (cierre a ciegas); Vender completo. A 375, 768 y 1280.
- Si entrás a una dirección que el cajero no puede usar (por ejemplo `/miembros`, `/reportes-erp`), anotá qué ve.
- **Nada de vender ni cobrar.** Al terminar, avisale al dueño para que vuelva a entrar como Dueño.

## 61. Informe (obligatorio)

- Capturas en `docs/capturas/ronda10/` (antes y después de lo que cambies, vistas de impresión, rol cajero).
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«17. Décima ronda (Aty)»**: por punto qué probaste, en qué tamaños,
  qué encontraste y qué arreglaste (archivos); tabla de estrés; tabla de impresión; tabla del rol cajero (pantalla ×
  qué ve); «Pendientes para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Undécima ronda (Aty) — ver por fin la impresión y el estrés, la hoja de atajos en pantalla y una pieza nueva

Fecha: 16-dic-2026. Claude revisó la décima ronda: **quedó bien** y está en el PR
[kcutz45/evi#11](https://github.com/kcutz45/evi/pull/11) (commit `6fc3c5c`). Los atajos de `lib/atajosErp.ts` se
comprobaron uno por uno contra el código, y los íconos de los 17 vacíos no cambiaron ningún texto.

**No deshagas** lo que Claude cambió encima de tu trabajo:
- `BuscadorVenta.tsx`: el campo vuelve a `text-sm` también en celular. Con `text-xs` lo que se escribe queda en
  12 px y el iPhone acerca la pantalla al tocar el campo (pasa con cualquier campo de menos de 16 px en iOS, pero
  14 px ya era lo de antes). **No bajes la letra de un campo donde se escribe.**
- El texto de ayuda de Vender vive ahora en `hooks/usePlaceholderVenta.ts`, con el ancho en
  `ANCHO_MIN_PLACEHOLDER_CON_TECLA` (`lib/constants.ts`). `BuscadorVenta` había llegado a 198 líneas.
- `HojaAtajos.tsx`: sin `autoFocus` en «Cerrar». Al estar abajo y fijo, el foco hacía que la hoja abriera a media
  lista, sin el título. **En una hoja larga, no pongas `autoFocus` en un botón de abajo.**
- La hoja **ya está conectada** (Claude): «?» fuera de un campo de texto, Ctrl + / en todo el ERP
  (`hooks/useHojaAtajos.ts`, en `MarcoErp`) y `BotonAtajos.tsx` (un teclado junto a Promos en Vender, solo `lg:`).

## Reglas de esta ronda (las mismas de la décima, más estas)

- **Si el navegador no funciona o no hay sesión, pará y avisale al dueño.** No escribas contraseñas ni PIN.
- Si una prueba **no se puede hacer** con tus herramientas, decilo **al empezar** y saltala; no la marques como
  hecha. Esta vez cada prueba que saltaste en la décima trae otra forma de hacerla: usala.
- **Solo diseño** (`src/components/`, `src/app/(erp)/`, archivos nuevos en `src/lib/`). No toques `supabase/`,
  `src/services/`, `src/hooks/`, `src/app/api/`, `lib/accesoErp.ts`, `lib/cn.ts`, `lib/constants.ts`, `tokens.ts` ni
  `globals.css`.
- **No crees datos**: nada de vender, cobrar, abonar, pagar, anular, recibir ni guardar. En asistentes, nunca el
  botón final. Los datos de prueba de esta ronda viven **solo en un archivo** (punto 62.2), nunca en la base.
- Reglas de diseño de siempre: 44 px hasta `lg` (nunca `md:h-*`), texto ≥ 12 px (≥ 14 px en campos donde se
  escribe), `cn()` no resuelve conflictos (ternario), sin `style`, sin hex, 200 líneas por archivo, 40 por función,
  cabecera, voseo, `Q1,250.00`. `npm run lint` y `npx tsc --noEmit` en verde.

## 62. Lo que quedó sin ver en la décima, de otra forma (ALTO)

1. **Impresión, con ayuda del dueño.** Vos no podés emular `print`, así que:
   - Primero **leé el código**: buscá `print:` en `src/components` (hoy hay 12 archivos: `BarraErp`, `MarcoErp`,
     `NavInferiorErp`, `etiquetas/Etiquetas.tsx`, `reportes/*`, `compras/porPagar/*Cuenta*`) y `Ticket80mm.tsx`.
     Anotá en una tabla qué se esconde al imprimir y qué **no** se esconde y debería (botones, barras, avisos,
     el botón del teclado nuevo, el «+» y el buscador).
   - Después **pedile al dueño** que abra Ctrl + P (**sin imprimir**, solo la vista previa) en: etiquetas con 3
     productos en la cola, `/reportes-erp`, el estado de cuenta de un proveedor y el ticket de una venta ya hecha
     (desde Caja → detalle → reimprimir, si existe). En claro y en oscuro. Que guarde las capturas en
     `docs/capturas/ronda11/` y mirá vos que no salgan barras ni botones, que nada se corte entre páginas y que el
     oscuro imprima igual que el claro.
   - Lo que encuentres en el código y se arregle solo con clases `print:hidden` / `print:…`, arreglalo. Si hace
     falta lógica (por ejemplo, otra ventana para el ticket), anotalo para Claude.
2. **Estrés con una página de prueba**, ya que no podés usar la consola:
   - Creá `src/app/(erp)/estres/page.tsx` y sus datos en `src/app/(erp)/estres/datosEstres.ts`. La página muestra,
     **con datos inventados en ese archivo**, los componentes que solo reciben props: la lista de ventas de Caja,
     la lista de Productos, la de Inventario, la de Clientes, la tabla de Compras, el ticket de Vender y
     `CabeceraPantalla` con 4 y con 8 números. Nombres de 60 letras, `Q1,234,567.89`, `V-001234567`, 50 filas.
   - **Ningún servicio ni hook que hable con Supabase**: si un componente necesita un hook para funcionar, no lo
     pongas y anotalo.
   - La página empieza con `if (process.env.NODE_ENV === 'production') notFound();`, con un comentario
     `// TEMPORAL: la borra Claude al revisar la undécima ronda`, y **no se enlaza** desde el menú ni el buscador.
   - Mirala a 320, 375, 768 y 1280, y a 1280 con zoom de 200 % (si el navegador no deja hacer zoom, 640 px de ancho
     es lo mismo). Claro y oscuro. Tabla en el informe: componente × tamaño × qué se rompe.
   - Lo que se rompa y se arregle con clases (`min-w-0`, `truncate`/`line-clamp-2`, `tabular`, `break-words`),
     arreglalo **en el componente**, no en la página de prueba.

## 63. La hoja de atajos en pantalla (MEDIO)

Nadie la vio todavía con el ojo de diseño. Ya se abre: tecla «?» (con el foco fuera de un campo), Ctrl + / o el
botón del teclado junto a Promos en `/vender`.
- A 768 y 1280, claro y oscuro: que los `<kbd>` se lean bien en oscuro (anillo y fondo), que los grupos se
  separen, que la franja de «Cerrar» de abajo no tape la última fila al bajar hasta el final.
- Teclado: Tab recorre la hoja sin focos ocultos, Esc la cierra y el foco **vuelve al botón del teclado** (si
  abriste con el botón). Si no vuelve, anotalo para Claude (eso es de `useVentana`).
- A 375: abrila con «?» desde el teclado del navegador; que no se rompa (no tiene que verse perfecta).
- El botón del teclado junto a Promos: mismo alto y misma familia visual que Promos, en claro y oscuro. Si no
  combina, ajustá **solo clases** en `BotonAtajos.tsx`.
- Comprobá que «?» **no** abre la hoja mientras escribís en el buscador de Vender, en Ctrl + K ni en un campo de
  un asistente.

## 64. Pasos de arranque — solo el diseño (MEDIO)

Pieza nueva de la idea 5 de Alegra (`docs/ERP_PROGRESO.md` §8.2: «Inicio en dos etapas»). Una empresa nueva hoy
cae en el Panel con tarjetas y nadie le dice por dónde empezar.

- Creá `components/erp/PasosArranque.tsx`: una tarjeta para el Panel que recibe por props la lista
  `{ id: string; titulo: string; texto: string; hecho: boolean; href: string; accion: string }[]` y la pinta como
  lista con marca de hecho (menta) o número, con **el primer paso sin hacer** resaltado (violeta, botón con
  `accion`) y los demás discretos. Arriba, «Vas 2 de 5» y una barra de avance hecha con **SVG** (no `style`).
- Cuando todos estén hechos no se pinta nada (`return null`): eso lo decide la lista que le llegue.
- Los pasos, en un archivo **nuevo** `src/lib/pasosArranque.ts` como constante (sin `hecho`, que lo calculará
  Claude): crear tus productos (`/productos/nuevo`), cargar el inventario inicial, abrir la caja, agregar a tu
  equipo (solo lo verá el Dueño: anotalo, no lo filtres vos) y hacer tu primera venta. **Leé las rutas reales**
  en `lib/routes.ts`; no inventes direcciones. Textos con voseo.
- Mostrala en la página de prueba del punto 62.2 con 0, 2 y 4 pasos hechos. A 320, 768 y 1280, claro y oscuro.
- **No la conectes** al Panel (saber qué está hecho es lógica): anotá en «Pendientes para Claude» dónde proponés
  ponerla dentro de `PanelInicio.tsx` y cómo debería verse junto a las tarjetas.

## 65. Cajero en oscuro y en tablet (BAJO, con el dueño)

En la décima solo se vio el cajero en claro. Si el dueño puede volver a entrar con la cuenta de **cajero**
(vos no escribís el PIN): Panel, Caja y Vender a 768 y 1280 **en oscuro**, más la hoja de atajos. Nada de vender ni
cobrar. Al terminar, avisale para que vuelva a entrar como Dueño. Si no puede, saltalo y decilo.

Lo que la décima encontró del cajero (`/reportes-erp` que falla en vez de bloquear, el «Miembros» que aparece un
instante, Registro de ventas vacío) **es lógica y lo hace Claude**: no lo toques.

## 66. Informe (obligatorio)

- Capturas en `docs/capturas/ronda11/` (antes y después de lo que cambies, vistas de impresión, página de
  estrés, hoja de atajos, pasos de arranque).
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«18. Undécima ronda (Aty)»**: por punto qué probaste, en qué
  tamaños, qué encontraste y qué arreglaste (archivos); tabla de impresión (código y vista previa); tabla de
  estrés; «Pendientes para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Duodécima ronda (Aty) — Compras como la quiere el cliente: nueva compra, en ruta y recomendación de compras

Fecha: 17-dic-2026. **La undécima ronda no tiene informe**: la §18 de `docs/ERP_CAMBIOS_SESION.md` no existe. Si la
terminaste, escribí primero ese informe y después empezá esta.

Claude ya dividió Compras en pantallas (sin commit todavía; leelas antes de diseñar):
- `/compras/que-comprar`: `components/erp/compras/queComprar/*`, `lib/queComprar.ts`, `hooks/useQueComprar.ts`.
- `/compras/en-camino`: `components/erp/compras/enCamino/*`, `lib/enCamino.ts`.
- `/compras/directa`: usa el asistente de Recibir (`compras/recepcion/*`) con `directa` y la hoja
  `compras/directa/HojaProductoRapido.tsx`. Al guardar manda a `/compras/facturas/nueva?recepcion=ID`.
- Menú en `components/erp/gruposNavErp.ts` y portada en `compras/inicio/PanelCompras.tsx`.

**Qué dijo el cliente al verlas** (17-dic, resumido):
- Lo importante en Compras es **comprar**: hacer una compra nueva, pedirle al proveedor, ver qué viene en ruta y
  qué conviene comprar. **Recibir mercadería no es la prioridad**: va al final o dentro de «En ruta».
- **Compra directa:** el proveedor puede ser cualquiera, también uno nuevo que se crea ahí mismo. Hay **dos tipos**:
  la compra que se hace y ya queda en la tienda o bodega, y la compra que se hace en la tienda del proveedor y se
  lleva **en tránsito**: al terminar, esa tiene que quedar «en ruta», no en el inventario.
- **«En camino» se llama «En ruta».**
- **«Qué comprar» no se entiende**: dice «Falta pedir» y un número, pero no explica qué pasa con cada producto.
  Lo quiere como **módulo de recomendación de compras**, con detalles claros y espacios separados. Puede vivir en
  otro módulo: por ahora dejalo en Compras y proponé dónde iría mejor en el informe.
- Lo de siempre: **evitemos modismos**. Textos claros y formales, con voseo, sin frases coloquiales.

## Reglas de esta ronda (las mismas de la undécima, más estas)

- **Solo diseño**: `src/components/`, `src/app/(erp)/`, archivos nuevos en `src/lib/` (funciones puras y tipos).
  No toques `supabase/`, `src/services/`, `src/hooks/`, `lib/accesoErp.ts`, `lib/constants.ts`, `tokens.ts` ni
  `globals.css`. **Lo que necesite datos nuevos lo hace Claude**: vos definís qué datos necesita la pantalla.
- Cada pantalla nueva o rediseñada se arma con **componentes que solo reciben props** y una **interfaz de datos**
  en un archivo nuevo de `src/lib/` (por ejemplo `lib/recomendacionCompras.ts` con `interface ProductoRecomendado`).
  Esa interfaz es el contrato con Claude: escribí al lado de cada campo de dónde sale o si hoy **no existe**.
- Para verlas con datos, una página temporal `src/app/(erp)/muestra-compras/page.tsx` con datos inventados en
  `muestra-compras/datosMuestra.ts`. Empieza con `if (process.env.NODE_ENV === 'production') notFound();` y el
  comentario `// TEMPORAL: la borra Claude al revisar la duodécima ronda`. **No se enlaza** desde el menú. Casos:
  lista vacía, 1 producto, 40 productos, nombres de 60 letras, montos de `Q1,234,567.89`.
- Las pantallas reales (`/compras/que-comprar`, `/compras/en-camino`, `/compras/directa`) **no se conectan** a lo
  nuevo: Claude las conecta después. Sí podés cambiar textos, orden y clases de lo que ya existe.
- **No crees datos**: nada de guardar compras, pedidos, productos ni proveedores. En asistentes, nunca el botón final.
- Reglas de diseño de siempre: 44 px hasta `lg`, texto ≥ 12 px (≥ 14 px en campos), sin `style`, sin hex, 200
  líneas por archivo, 40 por función, cabecera, voseo, `Q1,250.00`, carga / vacío / error. Lint y tsc en verde.

## 67. Menú y portada de Compras en el orden del cliente (ALTO)

1. En `gruposNavErp.ts`, Compras queda: **Resumen de compras**, **Nueva compra** (hoy «Compra directa»,
   `/compras/directa`), **Pedidos a proveedores**, **En ruta** (hoy «En camino», `/compras/en-camino`),
   **Recomendación de compras** (hoy «Qué comprar», `/compras/que-comprar`) y al final **Recibir mercadería**.
   Las rutas no cambian (Claude las renombra si hace falta); cambian las etiquetas y el orden.
2. `PanelCompras.tsx`: la tarjeta grande de arriba hoy es «Recibir mercadería». Pasa a ser **«Nueva compra»**, y
   Recibir queda como un acceso más. Mismo orden que el menú.
3. Cambiá «En camino» por «En ruta» en títulos, botones y textos de esas pantallas (`PantallaEnCamino`,
   `SeguimientoPedido`, `lib/enCamino.ts` en los textos, la portada). Revisá con `grep -rn "camino" src`.
4. Revisá los textos de Compras buscando modismos («¿Llegó el camión?», «te las deja», «tocalo para abrirlo»…) y
   proponé otros más formales. Cambiá los que estén en componentes; los que estén en `hooks/` anotalos para Claude.

## 68. Nueva compra: dos tipos y proveedor nuevo (ALTO)

Hoy es el asistente de Recibir con otro título (proveedor → dónde → productos → revisar). Diseñalo como compra:

1. **Primer paso nuevo: «¿Qué tipo de compra es?»** con dos opciones grandes:
   - **«Ya la tengo aquí»**: entra al inventario ahora, en la tienda o bodega que se elija.
   - **«Va en ruta»**: se compró en el local del proveedor y viene en tránsito; no entra al inventario hasta que
     se reciba, y queda en «En ruta» con la fecha en que se espera.
   Con «Va en ruta», el paso «¿Dónde la guardás?» cambia a **«¿A dónde va y cuándo llega?»** (destino y fecha).
   El último paso dice claramente qué va a pasar: «Entra al inventario de la Tienda» o «Queda en ruta hacia la
   Bodega; llega el jueves 19».
2. **Proveedor:** que se vea igual de fácil elegir uno de la lista que **crear uno nuevo** sin salir de la compra
   (hoy está el botón «+ Nuevo proveedor»; revisá que se note y que su hoja pida solo lo mínimo). Proponé si hace
   falta una opción «Proveedor sin registrar» y anotala para Claude.
3. **Productos:** el buscador y el botón «Producto nuevo» lado a lado (ya están; pulí cómo se ven a 375, 768 y
   1280). La hoja «Producto nuevo» está en `compras/directa/HojaProductoRapido.tsx`: revisá textos y orden.
4. Al final, el resumen muestra el **total** y si se pagó al contado o queda **a crédito** (eso se anota en la
   pantalla siguiente, la de factura: dejalo dicho en el resumen para que no sorprenda).
5. Arreglá lo que se vea en la captura del cliente: en «¿Dónde la guardás?», Tienda y Bodega dicen las dos «Se
   vende desde aquí.»; si las dos se venden, el texto no ayuda a elegir. Proponé un texto que diga qué es cada
   lugar (eso sale de `PasosInicioRecepcion.tsx`).
6. Todo con datos de muestra. **Lo que necesita lógica** (el tipo «Va en ruta» guardado como compra en tránsito,
   el paso nuevo dentro de `useRecepcion`) lo hace Claude: dejá los componentes listos con props
   (`tipo`, `onTipo`, `destino`, `llega`…) y escribí en el informe qué recibe y qué devuelve cada uno.

## 69. En ruta (ALTO)

Hoy muestra solo pedidos abiertos en tarjetas con etapas. Diseñala como «qué tengo en tránsito»:

1. Arriba, cifras claras: cuántas compras vienen en ruta, cuánto dinero suman, cuántas atrasadas y cuántas
   llegan hoy.
2. Cada compra en ruta muestra: proveedor, número, **de dónde viene** (pedido o compra directa «Va en ruta»),
   **a dónde va** (tienda o bodega), fecha de compra y fecha esperada, total, **si está pagada o a crédito**, y la
   lista de productos con cantidades (desplegable o en una ficha; vos decidís cuál se lee mejor en celular).
3. Las etapas tipo paquetería se quedan, con textos formales. El botón principal de cada una es **«Recibir»**.
4. Filtros o pestañas: Todas · Atrasadas · Hoy · Esta semana.
5. Interfaz de datos en `lib/` con lo que necesitás; marcá lo que hoy no existe (por ejemplo, el destino de un
   pedido y el «pagada / a crédito» no están en `types/pedidos.ts`).

## 70. Recomendación de compras con detalle (ALTO)

Es lo que el cliente dijo que no se entiende. Hoy cada fila dice: nombre, «Agotado · mínimo 34 bolsas» y una
cantidad sugerida. Rediseñala para que **explique cada recomendación**:

1. **Encabezado** con: cuántos productos conviene comprar, **cuánto costaría** comprar todo lo sugerido, y cuántos
   están agotados.
2. **Grupos separados** por urgencia, cada uno con su título y una frase que explique el grupo: «Agotados», «Se
   acaban en pocos días», «Bajo el mínimo». Y una forma de verlos **por proveedor** (para armar un pedido por
   proveedor).
3. **Cada producto** muestra, bien separado y con etiquetas:
   - cuánto hay en **cada lugar** (tienda, bodega) y el mínimo;
   - cuánto se vendió en los **últimos 30 días** y **para cuántos días alcanza** lo que hay;
   - lo que **ya viene en ruta**;
   - **el porqué** en una frase: «Se agotó hace 3 días y se venden unas 12 bolsas por semana».
   - **la sugerencia**: cuántas cajas, a qué costo (el último que se pagó) y el subtotal; último proveedor y fecha
     de la última compra.
   - la cantidad se puede cambiar y se puede quitar de la lista (como hoy).
4. Al final, por proveedor: **«Armar pedido a Distribuidora…»** y, si aplica, **«Comprar ahora»** (lleva a Nueva
   compra con los productos).
5. Vacío: que explique por qué no hay nada («Todo tiene existencia por encima de su mínimo») y qué hacer si a un
   producto le falta mínimo.
6. Interfaz `ProductoRecomendado` en `lib/recomendacionCompras.ts` con todos esos campos. Hoy **no existen**:
   ventas de 30 días por producto, existencia por lugar dentro de esta lista, último proveedor y última fecha de
   compra. Claude los saca de la base después: usá datos de muestra y marcalos.
7. En el informe, proponé si este módulo queda en Compras o se mueve (por ejemplo a Inventario o al Panel) y por qué.

## 71. Informe (obligatorio)

- Capturas en `docs/capturas/ronda12/`: antes y después de cada pantalla, a 375, 768 y 1280, en claro y oscuro.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«19. Duodécima ronda (Aty)»** (y la §18 de la undécima, si faltaba):
  por punto qué hiciste y en qué archivos; **las interfaces de datos** de 68, 69 y 70 con cada campo marcado
  «existe» o «falta»; textos que cambiaste (antes → después); «Pendientes para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Decimotercera ronda (Aty) — Listas de Productos y de Existencias: investigar primero, después rediseñar

Fecha: 17-dic-2026. Claude revisa la duodécima (§19 de `docs/ERP_CAMBIOS_SESION.md`) aparte; esta ronda no la toca.

**Qué hizo Claude en Productos** (sin commit; leelo antes de diseñar):
- Lista: `components/erp/productos/FilaProducto.tsx` (columnas Producto / Categoría / Hay / Precio de venta /
  Avisos; `PreciosEnRenglones` pone una presentación por renglón), `ListaProductos.tsx`, `TarjetaProducto.tsx`
  (cuadrícula), `FiltrosProductos.tsx`. «Hay» sale de `textoHay` en `lib/inventario.ts`.
- Ficha: `components/erp/precios/FichaProducto.tsx`, `productos/CostoProducto.tsx`, `productos/variantes/*`.

**Qué dijo el cliente al ver la lista nueva** (17-dic, con captura a 1600 px): «aquí hacemos lo mismo». La lista
sigue sin verse bien. Lo que se ve en la captura:
- Un producto con 4 presentaciones ocupa **4 renglones de alto** (Bolsa, Media Docena, Docena, Caja): la lista se
  vuelve larga y desigual (filas de 1, 2 y 4 renglones).
- «Hay» se parte en dos líneas: «24 Caja + 1 Media Docena + 2 Bolsa».
- Mucho espacio vacío: la columna «Avisos» casi siempre está vacía y los precios quedan lejos de su nombre.
- Mayúsculas y minúsculas mezcladas que vienen de los datos («CAJA», «Caja»).
- En la cuadrícula dijo antes que se ve mejor, pero que las tarjetas eran chicas (ya se agrandaron).

**Y de la lista de Existencias** (`/inventario`, captura a 1600 px): «igual esta pantalla». Lo que se ve:
- Cada fila repite sus propios rótulos («DÓNDE», «MÍNIMO 15», «COSTO / BOLSA», «PRECIO / BOLSA», «VALE») en vez de
  una sola cabecera de columnas: mucho texto gris que se repite.
- «Dónde» apila Tienda y Bodega con los números lejos, a la derecha; la barra del mínimo no dice qué significa.
- El renglón de abajo del nombre repite lo mismo dos veces: «368 bolsas · 24 Caja + 1 Media Docena + 2 Bolsa».
- Filas altas y muy separadas: en una pantalla de PC caben 3 productos.

## Reglas de esta ronda

- **Primero investigar, después diseñar.** Nada de código hasta terminar el punto 72.
- Podés cambiar: `components/erp/productos/{FilaProducto,ListaProductos,TarjetaProducto,FiltrosProductos}.tsx`,
  `components/erp/inventario/{ListaInventario,FilaExistencia,TarjetaExistencia,BarraExistencia,FiltrosInventario}.tsx`,
  componentes nuevos en `components/erp/productos/lista/` o `components/erp/inventario/lista/`, funciones puras nuevas en `src/lib/` y una página
  temporal `src/app/(erp)/muestra-productos/` (con `if (process.env.NODE_ENV === 'production') notFound();` y
  `// TEMPORAL: la borra Claude al revisar la decimotercera ronda`; no se enlaza desde el menú).
- No toques `supabase/`, `src/services/`, `src/hooks/`, `lib/accesoErp.ts`, `lib/constants.ts`, `tokens.ts`,
  `globals.css` ni la ficha del producto. **Si el diseño necesita un dato que hoy no llega** (por ejemplo cuánto hay
  por presentación, costo o ganancia en la lista, última venta), no lo inventes en la pantalla real: usalo en la
  muestra y anotalo para Claude.
- **No crees datos**: no guardes productos, precios ni archivados. Nada de «Archivar» en productos reales.
- Reglas de diseño de siempre: 44 px hasta `lg`, texto ≥ 12 px, sin `style`, sin hex, 200 líneas por archivo,
  40 por función, cabecera, voseo, `Q1,250.00`, carga / vacío / error, teclado. Sin modismos. Lint y tsc en verde.

## 72. Investigación de pantallas (ALTO, antes de diseñar)

1. Mirá cómo muestran **una lista de productos con varias presentaciones o variantes y varios precios**, y **una
   lista de existencias por bodega** (cuánto hay en cada lugar, mínimo, costo y valor), al menos
   6 sistemas, solo en páginas públicas (documentación, centro de ayuda, demos abiertas, capturas oficiales; **sin
   crear cuentas ni iniciar sesión**). Por ejemplo: Shopify (Productos y variantes), Square for Retail, Loyverse,
   Odoo Inventario / Punto de venta, Zoho Inventory, Alegra (Guatemala), Lightspeed Retail, Bind ERP, Vend, y las
   guías de tablas de Material Design, Atlassian, Shopify Polaris o Carbon (IBM).
2. Para cada uno anotá: qué columnas muestra, **cómo resuelve varias presentaciones o precios** (un rango «Desde
   Q10.00», un número «4 precios», filas que se abren, subfilas, chips), cómo muestra la existencia, qué hace en
   celular y qué tiene de bueno o de malo para una tienda de barrio o una abarrotería de Guatemala.
3. Escribilo en `docs/investigacion/lista-productos.md` (las dos listas): una tabla de comparación, el enlace de cada fuente y una
   **recomendación**. Capturas propias de páginas públicas en `docs/capturas/ronda13/referencias/` (si la página no
   deja, describila; no copies textos largos).

## 73. Tres propuestas en la muestra (ALTO)

En `/muestra-productos`, con datos inventados en `muestra-productos/datosMuestra.ts` (1 presentación, 2, 4 y 7;
nombres de 60 letras; existencia en varias presentaciones; sin precio; sin código; 16 variantes; archivado;
`Q1,234,567.89`), armá **tres maneras** de la lista, una al lado de la otra o con un selector:
- **A. Compacta**: una fila por producto de alto parejo, con el precio principal (o «Desde Q10.00 · 4 precios») y
  el detalle al abrir la fila.
- **B. Con subfilas**: el producto arriba y sus presentaciones como subfilas (presentación · trae · precio · hay).
- **C. La que salga de tu investigación** si es distinta.
Cada una a 375, 768, 1280 y 1600, en claro y oscuro. En celular, ninguna puede verse amontonada.

## 74. Aplicar la que elija el dueño (MEDIO)

Mostrale las tres al dueño (capturas en el informe). Cuando elija, pasala a la lista real (`FilaProducto`,
`ListaProductos`, y la cuadrícula si hace falta para que se parezcan). Con los datos que ya llegan; lo que falte,
para Claude. Probá con el buscador, los filtros, «Por categoría», «Archivados» y el teclado (Tab, Enter abre la
ficha). Si el dueño todavía no eligió al terminar, dejá aplicada la que recomendás y decilo en el informe.

## 75. Lista de Existencias (ALTO)

1. Con lo que aprendiste en 72, armá en la muestra (`/muestra-productos?lista=existencias` o una sección aparte)
   **dos propuestas** para `/inventario`: una sola cabecera de columnas en PC (sin rótulos repetidos por fila),
   cuánto hay **en cada lugar en columnas propias** (Tienda, Bodega, o las que tenga la empresa: pueden ser 1 o 5),
   el mínimo con texto claro («Bajo: faltan 12») en vez de una barra sola, costo, precio y valor alineados a la
   derecha, y el total en presentaciones **una sola vez**.
2. Casos de muestra: 1 lugar y 4 lugares, producto agotado, bajo el mínimo, sin costo, con lotes, 16 variantes,
   número de `Q1,234,567.89`. Las tarjetas de arriba (Vale el inventario, Con existencia…) y el aviso de lotes se
   quedan, pero revisá que no ocupen media pantalla en celular.
3. Igual que en 74: el dueño elige y la pasás a `FilaExistencia`/`ListaInventario` (y `TarjetaExistencia` en la
   cuadrícula), con los datos que ya llegan. Probá los filtros Todas / Tienda / Bodega / Solo bajos, «Por categoría»
   y el teclado. Los botones Ajuste, Merma, Traslado e Inventario inicial no se tocan.

## 76. Validar todo lo que hizo Claude hoy (ALTO)

Claude hizo estas pantallas el 17-dic sin commit. Revisalas como usuaria, **sin guardar nada** (en asistentes, nunca
el botón final; en hojas, cerrar sin guardar):

| Pantalla | Archivos |
|---|---|
| Clientes en lista: columnas en PC, tarjetas en celular, filtros Todos / Deben / Vencido | `clientes/{PantallaClientes,TarjetaCliente}.tsx`, `lib/listaClientes.ts` |
| Movimientos (`/inventario/movimientos`): historial por tipo, tarjetas que se abren | `inventario/historial/*`, `lib/movimientos.ts` |
| Inventario inicial: 3 pasos, «Sin existencia todavía», «Ver los ya cargados» | `inventario/{InventarioInicial,SinExistenciaInicial}.tsx` |
| Ficha del producto: Hay / Costo / Precio / Ganancia, tabla de presentaciones, costo estimado, variantes | `precios/FichaProducto.tsx`, `productos/CostoProducto.tsx`, `productos/ficha/*`, `productos/variantes/*` |
| Nuevo producto, paso 3 «Costo y precio de venta» y Revisar | `productos/{PasoPrecios,PasoRevisar}.tsx` |
| Compras: Recomendación de compras, En ruta, Nueva compra con «Producto nuevo» | `compras/{queComprar,enCamino,directa}/*` |

1. **Regla de ancho** (`docs/ERP_DISENO.md` §«Regla de ancho»): nada de `max-w-*` + `mx-auto` en pantallas. Claude
   la rompió en Movimientos y en la lista de Productos (ya corregido); buscá si quedó otra con
   `grep -rn "max-w-" src/components/erp src/app/\(erp\)` y en PC a 1600 px que no queden franjas vacías.
2. Cada una a 375, 768, 1280 y 1600, en claro y oscuro: nada amontonado, cortado ni encimado; 44 px hasta `lg`;
   texto ≥ 12 px; estados de carga, vacío y error; teclado (Tab, Enter, Escape cierra hojas, foco visible).
3. Textos: sin modismos, voseo, `Q1,250.00`. Anotá los que cambiarías.
4. Lo que sea de clases o textos en `components/` lo arreglás vos; lo que sea de datos o lógica (`lib/`, `hooks/`,
   `services/`) va a «Pendientes para Claude» con la pantalla, el tamaño y qué pasa.

## 77. Informe (obligatorio)

- Capturas en `docs/capturas/ronda13/`: las dos listas de antes, las propuestas y las finales, a 375, 768, 1280 y 1600,
  en claro y oscuro.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«20. Decimotercera ronda (Aty)»**: resumen de la investigación y enlace
  al documento, cuál eligió el dueño en cada lista (o cuál recomendás y por qué), qué archivos cambiaste, **datos que faltan** para
  Claude, **la validación del punto 76 en una tabla** (pantalla · tamaño · qué viste · qué arreglaste), «Pendientes
  para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Decimocuarta ronda (Aty) — validar lo nuevo como Dueño y diseñar la compra al instante con su pago

Fecha: 17-dic-2026. Claude ya revisó y subió la decimotercera ronda y tus cambios en Pedidos y en Vender
(commits `5b08dcf` y `27bef77`). En Vender corrigió una cosa: en PC, con un ticket largo, **Cobrar se salía de la
pantalla**; ahora la pantalla mide lo que la ventana y el ticket se desplaza por dentro (`PantallaVender.tsx`,
`TicketVenta.tsx`). Tenelo en cuenta si volvés a tocar ese diseño.

**Qué hizo Claude hoy** (ya está en el PR; leelo antes de empezar):
- **Ficha del producto** (`/productos/[id]`): panel «Por unidad», «Existencia valorada» y «Ventas y ganancias» con
  intervalo (Hoy, Esta semana, Este mes, Este año, Elegir fechas); tabla de precios con el editor dentro de la misma
  fila; «Movimientos» desplegable, cada movimiento se abre con su detalle y el botón «Ver ticket».
  Archivos: `productos/ficha/*`, `precios/FichaProducto.tsx`, `kardex/{KardexProducto,FilaKardex}.tsx`.
- **Recomendación de compras** (`/compras/que-comprar`): ya usa datos reales (ventas de 30 días, existencia por
  ubicación, última compra). «Armar pedido» y «Comprar ahora» llevan la lista al pedido o a la compra.
  Archivos: `compras/recomendacion/*`, `lib/armarRecomendacion.ts`.
- **En ruta** (`/compras/en-camino`): tus tarjetas con los pedidos abiertos (`compras/enRuta/*`).
- **Nueva compra** (`/compras/directa`): «Ya la tengo aquí / Va en ruta» arriba del paso Proveedor; «Va en ruta»
  sigue como pedido. `PasoDestinoCompra` y `ResumenNuevaCompra` se borraron porque repetían pasos que ya existían.
- **Costo sugerido al comprar**: ahora es el del último comprobante. La COCA JUMBO sugiere Q88.00, ya no Q93.29.

**Lo que pidió el dueño y todavía no existe** (§20 de `docs/ERP_CAMBIOS_SESION.md`, «Retroalimentación del dueño»):
quien sale a comprar fuera del local quiere registrar **en un solo flujo** qué compró, si ya entró o viene en ruta y
**cómo pagó**: con qué cuenta (efectivo que llevaba, caja o banco), con qué medio, cuánto (todo o una parte) o si
quedó a crédito. Hoy Nueva compra guarda la mercadería y después salta a otra pantalla («Registrar compra») para el
documento y el pago: son dos momentos y confunde.

## Reglas de esta ronda

- **Probá como Dueño.** En la ronda anterior todo se vio como Cajero y varias pantallas quedaron sin ver. Si la
  sesión dice «Tu rol: Cajero», pedile al dueño que entre con su cuenta de Dueño; vos no escribís contraseñas.
- **No guardes nada**: en asistentes, nunca el botón final; en hojas, cerrar sin guardar; en Vender, nunca Cobrar
  (si armás un ticket de prueba, vacialo al terminar). No crees pedidos, compras, productos ni pagos.
- Podés cambiar: componentes en `components/erp/` de las pantallas que validás (clases y textos), componentes nuevos
  en `components/erp/compras/compraInstante/`, funciones puras nuevas en `src/lib/` y una página temporal
  `src/app/(erp)/muestra-compra-instante/` (con `if (process.env.NODE_ENV === 'production') notFound();` y
  `// TEMPORAL: la borra Claude al revisar la decimocuarta ronda`; no se enlaza desde el menú).
- No toques `supabase/`, `src/services/`, `src/hooks/`, `lib/accesoErp.ts`, `lib/constants.ts`, `tokens.ts` ni
  `globals.css`. Lo que necesite datos o lógica va a «Pendientes para Claude».
- **Regla de ancho**: nada de `max-w-*` + `mx-auto` en pantallas; revisá a 1600 px que no queden franjas vacías.
- Lo de siempre: 44 px hasta `lg`, texto ≥ 12 px, sin `style`, sin hex, 200 líneas por archivo, 40 por función,
  cabecera, voseo sin modismos, `Q1,250.00`, carga / vacío / error, teclado. Lint y tsc en verde. No hagas commit.

## 78. Validar lo de Claude como Dueño (ALTO)

Cada pantalla a 375, 768, 1280 y 1600, en claro y oscuro:

| Pantalla | Qué revisar |
|---|---|
| Ficha del producto (COCA JUMBO, Bom Bom Colombina) | Los tres bloques del panel; cambiar el intervalo y «Elegir fechas»; abrir el editor de precios en la fila y **cancelar**; abrir movimientos, abrir uno de venta y «Ver ticket» |
| Recomendación de compras | «Por urgencia» y «Por proveedor»; cambiar una cantidad y «Quitar»; «Armar pedido» y «Comprar ahora» abren el asistente con la lista (salí con Cancelar) |
| En ruta | Hoy no hay pedidos abiertos: revisá el vacío y los filtros. Si el dueño tiene un pedido abierto, revisá las tarjetas, el detalle de productos y «Recibir» (sin guardar) |
| Nueva compra | «Ya la tengo aquí» sigue los 4 pasos; «Va en ruta» abre el pedido; el costo sugerido de COCA JUMBO con Distribuidora Prueba es Q88.00 |
| Pantallas que no viste en la 13 | `/inventario/inicial`, `/productos/nuevo` (pasos 3 y Revisar), «Producto nuevo» dentro de Nueva compra |

Anotá en una tabla qué viste, qué arreglaste (clases o textos) y qué queda para Claude.

## 79. Tus cambios de Vender y Pedidos en oscuro y con teclado (ALTO)

1. `/vender` y `/compras/pedidos` en **oscuro** (no se vieron) y a 1024 y 1600: contraste de los accesos rápidos
   (Escanear, Promos, Elegir cliente, Cliente nuevo), del día de hoy en el calendario y de los fondos suaves.
2. Vender con el teclado: F2, F6, F8, F9 (no cobres: cerrá con Escape), Tab entre líneas del ticket.
3. **Ticket largo**: agregá unos 8 productos distintos (sin cobrar) y comprobá a 1280 × 800 y a 1280 × 560 que el
   ticket se desplaza por dentro y «Cobrar» siempre queda a la vista. Después vaciá el ticket.

## 80. Compra al instante: diseño del flujo con su pago (ALTO)

En `/muestra-compra-instante`, con datos inventados, armá cómo sería Nueva compra **de principio a fin en un solo
flujo**:
1. **Tipo**: «Ya la tengo aquí» o «Va en ruta» (reusá `nuevaCompra/PasoTipoCompra.tsx`).
2. Proveedor, dónde se guarda (o a dónde llega y cuándo, si va en ruta) y productos: los pasos que ya existen,
   sin rehacerlos.
3. **Paso nuevo «Pago»**: ¿pagaste ahora? **Sí, todo** · **Sí, una parte** · **No, quedó a crédito**. Si pagó:
   cuenta de origen (caja abierta, efectivo que llevaba, banco), medio (efectivo, transferencia, cheque, tarjeta),
   referencia cuando haga falta y monto. Si fue una parte, cuánto queda por pagar y cuándo vence.
4. **Revisar y guardar**: una sola frase de lo que va a pasar, por ejemplo «Entra al inventario de Tienda, se pagan
   Q2,700.00 por transferencia desde Banco Industrial y no queda saldo».
5. Casos de muestra: contado completo, pago parcial, crédito, va en ruta ya pagada, proveedor régimen pequeño
   (sin IVA separado), total de `Q1,234,567.89`, caja cerrada (no se puede pagar desde caja: decirlo claro).
6. Componentes puros por props en `components/erp/compras/compraInstante/` y un contrato de datos en
   `lib/compraInstante.ts` con **cada campo marcado «existe» o «falta»**, como en la ronda 12. Reusá
   `compras/CamposPago.tsx` si sirve. Hoy el pago de una compra se registra con `confirmarFactura` y
   `pagarProveedor` (lectura: `hooks/useCompra.ts`); **una compra en ruta pagada por adelantado no existe en la
   base**: marcalo «falta».
7. A 375, 768, 1280 y 1600, en claro y oscuro. En celular, el paso Pago no puede verse amontonado.

## 81. Informe (obligatorio)

- Capturas en `docs/capturas/ronda14/`: lo que arreglaste (antes y después) y cada paso de la muestra de 80, a 375,
  768, 1280 y 1600, en claro y oscuro.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«21. Decimocuarta ronda (Aty)»**: la tabla de 78 (pantalla · tamaño ·
  qué viste · qué arreglaste), lo de 79, el contrato de 80 con «existe» / «falta», textos que cambiaste
  (antes → después), «Pendientes para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Decimoquinta ronda (Aty) — pantallas compactas: Compras registradas primero

Fecha: 23-dic-2026. Claude ya revisó y subió la decimocuarta ronda (commit `c29f8a1`).

**Lo nuevo de Claude**, sin commit todavía. Es la compra al instante, fase 1:
- `/compras/directa` tiene ahora 5 pasos. El nuevo es **«Documento y pago»**: comprobante; «Sí, todo / Sí, una parte /
  No, quedó a crédito»; cuenta y medio de pago.
- «Revisar y guardar» muestra arriba la frase «Qué va a pasar».
- Un solo botón guarda la mercadería, la compra y el pago. Tu muestra `/muestra-compra-instante` ya se borró: quedó integrada.
- Archivos: `components/erp/compras/compraInstante/{PasoDocumentoPago,ModalidadPago,ResumenCompraDirecta}.tsx`,
  `hooks/useCompraDirecta.ts`, `lib/compraDirecta.ts`.

**Qué dijo el dueño al probar** (23-dic):
- **Compras registradas** (`/compras/facturas`) **se ve muy desordenada**.
- Lo que se busca es **más compacto: no llenar pantallas por gusto**.
- Hoy cada compra es una tarjeta alta, con el círculo de la inicial, mucho aire y el botón «Anular» en cada fila. Además,
  uno de los «Anular» tiene fondo y los demás no.
- La compra con saldo («Debés Q5,299.97 · abonaste Q5,000.00» y «Pagar») queda perdida en medio de las pagadas.
- En 1280 × 800 apenas se ven 6 compras.

## Reglas de esta ronda (las de la decimocuarta, más estas)

- **Compacto es la meta**:
  - Filas, no tarjetas, cuando la información cabe en una línea.
  - Nada de aire, iconos ni círculos decorativos que no ayuden a decidir.
  - Mide **cuántas filas se ven a 1280 × 800 antes y después**, y anotalo.
- Lo compacto no rompe lo de siempre: **44 px de toque hasta `lg`** (en PC pueden ser 36–40 px), texto ≥ 12 px,
  carga / vacío / error y teclado.
- **No guardes nada**: no anules ni pagues ninguna compra, solo abrí las hojas y cerralas.
- Solo componentes y clases o textos. No toques `src/hooks/`, `src/services/`, `src/lib/` (salvo funciones puras
  nuevas), `supabase/`, `tokens.ts` ni `globals.css`. Lo que necesite datos va a «Pendientes para Claude».

## 82. Compras registradas compacta (ALTO)

Archivos: `components/erp/compras/{ListaFacturas,FilaFactura}.tsx`, más los que usen.

1. **Lo que se debe, primero**: arriba, las compras con saldo, con su «Pagar» bien visible. Abajo, las pagadas, más
   discretas. Si ya hay filtros, revisá que sigan funcionando.
2. **En PC, una fila por compra** (tabla densa): proveedor · documento · fecha · total · estado · acciones.
   - Total alineado a la derecha y con `tabular`.
   - El estado es una etiqueta chica.
   - «Anular» es igual en todas las filas. Proponé llevarlo a un menú «⋯» o al detalle, para que no se repita.
3. **En celular, dos líneas por compra** como máximo, sin el círculo de la inicial (o justificá por qué sirve).
4. El aviso de vencimiento («Vence en 3 días») y el de saldo («Debés … · abonaste …») se mantienen, pero en la misma
   fila, no como bloque aparte.
5. A 375, 768, 1280 y 1600, en claro y oscuro. Con 0, 1 y muchas compras.

## 83. Revisión de compactas en Compras y Pagos (MEDIO)

Con el mismo criterio, revisá:
- la portada de Compras
- Pedidos
- Recibir mercadería (la lista de recepciones)
- Pagos a proveedores (`porPagar/PantallaPorPagar.tsx`)
- Proveedores

Arreglá lo que sea solo de clases (espacios, tarjetas de más, títulos que repiten). Lo que pida cambiar datos va a
«Pendientes para Claude». Tabla: pantalla · filas visibles a 1280 × 800 antes → después · qué cambiaste.

## 84. Validar el paso «Documento y pago» de Nueva compra (MEDIO)

1. Recorré `/compras/directa` hasta «Revisar y guardar» **sin guardar**: los tres tipos de pago, el aviso cuando falta
   el monto de una parte y la frase «Qué va a pasar». Para salir, usá Cancelar.
2. Revisalo a 375, 768, 1280 y 1600, en claro y oscuro, con el mismo criterio compacto. Podés cambiar clases y textos
   de los tres componentes de `compraInstante/`; la lógica no.

## 85. Informe (obligatorio)

- Capturas en `docs/capturas/ronda15/`: antes y después de 82 y 83, y el paso de 84, a 375 y 1280 como mínimo.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«22. Decimoquinta ronda (Aty)»**:
  - qué hiciste y en qué archivos
  - la tabla de filas visibles
  - textos que cambiaste (antes → después)
  - «Pendientes para Claude» y «No lo vi en pantalla»
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Decimosexta ronda (Aty) — todas las pantallas con el criterio de Compras registradas

Fecha: 23-dic-2026. Claude ya revisó y subió la decimoquinta ronda (commit `b120a25`). Le cambió dos cosas:
«sin núm.» → «sin número» y una condición repetida en `FilaFactura.tsx`.

**Lo que dijo el dueño** (23-dic):
- Compras registradas le gustó: es más sencilla y más intuitiva, con las acciones arriba y sin espacios grandes.
- **Quiere lo mismo en todas las pantallas**: revisarlas una por una, con lo que ya estudiaste de cada una, y reajustarlas.
- **Si una pantalla ya está bien, se queda como está**: no la toques solo por tocarla.

**Menú nuevo (Claude, sin commit todavía)** en `components/erp/gruposNavErp.ts`:
- **Ventas**: Clientes y fiado, Combos y Listas de precios.
- **Compras**: Resumen de compras, Nueva compra, Pedidos a proveedores, En ruta, Recibir mercadería y Recomendación de
  compras.
- **Proveedores**: Lista de proveedores, Compras registradas y Por pagar.
- **Inventario**: sin Combos ni Listas de precios.
- Desaparecen «Pagos a proveedores» y «Contactos».
- Las direcciones de las pantallas no cambian. Las migas de pan que digan «Compras» o «Contactos» se pueden ajustar
  (solo el texto).

## Reglas de esta ronda (las de la decimoquinta)

- **El modelo es Compras registradas**:
  - El título va con su frase corta y la acción principal arriba a la derecha.
  - Filas densas en PC; en celular, dos líneas como máximo.
  - Las acciones secundarias van en un menú «⋯».
  - Lo urgente va arriba.
  - Nada de círculos, iconos grandes ni aire que no ayude a decidir.
- **Medí antes y después** cuántas filas o cuánto contenido útil se ve a 1280 × 800 y a 375 × 812.
- **No guardes nada**: nunca el botón final, nunca Cobrar. Abrí las hojas y cerralas.
- Solo componentes, clases y textos. No toques `src/hooks/`, `src/services/`, `src/lib/` (salvo funciones puras
  nuevas), `supabase/`, `tokens.ts` ni `globals.css`. Lo que necesite datos va a «Pendientes para Claude».
- **Vender y Caja**: solo ajustes chicos y probados con teclado. Son las pantallas que más se usan y no se pueden romper.
- 44 px de toque hasta `lg`, texto ≥ 12 px, carga / vacío / error, regla de ancho (nada de `max-w-*` + `mx-auto`).

## 86. Las cifras de arriba en celular (ALTO)

`CabeceraPantalla` (las tarjetas de números que usan muchas pantallas) apila las 3 cifras en celular. En Compras
registradas, por ejemplo, ocupan media pantalla antes de la lista. Hacelas compactas en `< md`: una fila de 3 o
una franja que se desliza de lado. Revisá cada pantalla que la usa, porque el cambio las afecta a todas.

## 87. Revisión de todas las pantallas (ALTO)

Recorré cada una a 375 y 1280, en claro y oscuro. Ajustá solo las que lo necesiten:

| Módulo | Pantallas |
|---|---|
| Arriba | Panel, Pendientes |
| Ventas | Vender (con cuidado), Clientes y la ficha del cliente con su fiado, Combos, Listas de precios |
| Compras | Resumen, Pedidos y pedido nuevo, En ruta, Recibir, Recomendación |
| Proveedores | Lista, la cuenta del proveedor (`/compras/proveedores/[id]`), Compras registradas, Por pagar |
| Inventario | Productos y la ficha, Existencias, Movimientos, Inventario inicial, Lotes pendientes, Categorías, Etiquetas |
| Caja y bancos | Turnos de caja (con cuidado), Cuentas de dinero |
| Otros | Reportes, Miembros |

Para cada pantalla anotá **«se quedó igual» (y por qué) o «se ajustó»**, con qué cambiaste.

## 87b. Menú del celular según la referencia del dueño (ALTO)

El dueño mandó una referencia: `docs/capturas/ronda16/referencia-menu-movil.webp`. **Usala por la forma, no por los
colores**: nuestros colores salen de los tokens (violeta `primary` en vez del naranja).

Lo que pide:
- Hoy la barra de abajo se ve muy apretada y tiene demasiadas opciones.
- Quiere **solo las que se usan todos los días** en la barra.
- El resto va en **un botón aparte («Más») que abre un panel**.

Cómo se ve en la referencia:
1. **Barra flotante tipo píldora** separada del borde, con fondo oscuro, iconos claros y sin texto debajo. La opción
   activa va dentro de un círculo de color. Máximo 5 botones; proponé cuáles (por ejemplo: Panel, Vender, Caja,
   Productos y Más). Cada botón tiene nombre accesible (`aria-label`) y mide 44 px o más.
2. **El panel de «Más»** es una lista de filas: icono, nombre y flecha `›`, con el espacio justo, agrupadas por módulo
   según el menú nuevo (Ventas, Compras, Proveedores, Inventario, Caja y bancos, Reportes, Miembros).
3. La barra no tapa contenido: revisá que las pantallas dejen espacio abajo, sobre todo Vender (barra del cobro) y
   los asistentes (barra Atrás/Seguir).

Archivos: `components/erp/NavInferiorErp.tsx`, `HojaMasErp.tsx` y las clases que hagan falta. Cuáles van en la barra
se decide en la constante de botones de la barra; si eso vive en `lib/`, anotá tu propuesta para Claude.

## 87c. Panel: un resumen real, armado con «gadgets» que se pueden ajustar (ALTO)

**Lo que dijo el dueño** (23-dic):
- El Panel de hoy no le gusta: es muy básico.
- Quiere un **resumen real y estructurado**, donde encuentre lo que necesita:
  - cuánto se vendió hoy
  - qué se recibió
  - cuánto dinero hay
  - lo más vendido
- **«Qué hay que hacer hoy»** se queda, pero en una parte chiquita al lado izquierdo, junto a recordatorios y su
  calendario.
- **Quiere poder ajustar el Panel**: elegir qué bloques ver y en qué orden, como gadgets.

**Qué datos hay hoy** (`lib/panelHoy.ts`, de `today_panel`):
- **Ventas**: hoy, número de ventas, ayer a esta hora, el mes contra el mes anterior, el total por día y lo más vendido.
- **Tareas**:
  - bajo mínimo
  - pedidos de hoy, atrasados y en ruta
  - cobros vencidos (cuántos y monto)
  - pagos de la semana y vencidos
  - desde cuándo está abierto el turno

Lo demás («qué se recibió hoy», «cuánto dinero hay» por cuenta, recordatorios) **no viene en el panel**. Existe en
otras pantallas, pero hay que traerlo.

**Referencia del dueño**: `docs/capturas/ronda16/referencia-panel.png`. Usala por la estructura, no por los colores
(los nuestros salen de los tokens) ni por los datos de ejemplo:
- **Arriba, 4 tarjetas de cifras** con su línea de tendencia chica y el «contra el periodo anterior». Para nosotros:
  ventas de hoy (contra ayer), ventas del mes (contra el mes anterior), dinero disponible y por pagar. Que se pueda
  elegir cuáles.
- **Una gráfica grande** de ventas del mes, con selector de periodo (los datos por día ya existen).
- Al lado, una **dona de ventas por categoría** (eso **falta** en los datos).
- **Abajo, tablas cortas con «Ver todo»**: lo más vendido (existe) y las últimas ventas o lo recibido hoy (falta).
- El mapa de la referencia no aplica a nosotros: no lo pongas.
- Un **selector de fechas** arriba a la derecha, que cambia todo el Panel.

**Qué hacer**:
1. En una página temporal `src/app/(erp)/muestra-panel/` (con `notFound()` en producción y la nota
   `// TEMPORAL: la borra Claude al revisar la decimosexta ronda`), diseñá el Panel nuevo con datos inventados:
   - **Columna izquierda angosta** (en PC): qué hay que hacer hoy, recordatorios y un calendario chico con los
     pedidos y pagos de la semana.
   - **Zona principal, en gadgets**:
     - Ventas de hoy (contra ayer)
     - Lo recibido hoy (entregas y su valor)
     - Dinero disponible (caja abierta y cada cuenta)
     - Lo más vendido
     - Por pagar y por cobrar
     - Ventas del mes
   - Cada gadget lleva título, cifra principal, un detalle corto y un enlace a su pantalla, y se ve compacto, al
     estilo de Compras registradas.
   - **Modo «Ajustar panel»**: un botón arriba que permite mostrar u ocultar cada gadget y cambiar su orden
     (con botones subir y bajar, que funcionen con teclado; no dependas solo de arrastrar). Un botón «Listo» sale
     del modo.
   - En celular, una columna, con lo de hoy arriba y los gadgets debajo.
2. Componentes puros por props en `components/erp/panel/` (nuevos) y el contrato en `lib/panelGadgets.ts`: la lista de
   gadgets con su clave, título y datos, **cada campo marcado «existe» o «falta»**. Guardar la preferencia de cada
   persona (qué gadgets ve y en qué orden) es de Claude: anotá qué necesitás.
3. A 375, 768, 1280 y 1600, en claro y oscuro. Con un gadget sin datos (vacío) y uno con error.

## 87d. Barra lateral: que se note dónde estás (ALTO)

**Lo que dijo el dueño** (23-dic): la barra lateral de PC es muy simple. Se pierde dónde está seleccionado, qué se
está viendo y cómo se despliegan los grupos. Mirá la barra de la referencia del Panel
(`docs/capturas/ronda16/referencia-panel.png`):
1. **La pantalla activa con un fondo lleno y claro** (en la referencia, la «píldora» de Dashboard), y el grupo que la
   contiene marcado aunque esté cerrado.
2. **Grupos que se despliegan con una flecha** que gira, con los hijos un poco adentro y una línea guía. Al entrar a
   una pantalla, su grupo se abre solo.
3. **Quién está trabajando**: nombre, rol y negocio visibles. En la referencia va arriba a la derecha con la foto o la
   inicial; proponé si va arriba o al pie de la barra.
4. Con teclado: Tab recorre, Enter abre o cierra el grupo y el foco se ve.

Archivos: `components/erp/BarraErp.tsx`, `EntradaBarraErp.tsx` y `AccionesBarraErp.tsx`. El orden de los grupos está
en `gruposNavErp.ts`: no lo cambies.

## 87e. Cifras alineadas en tablas: la «Q» a la izquierda y los números a la derecha (ALTO)

**Lo que dijo el dueño** (23-dic): en las columnas de montos (por ejemplo TOTAL en Compras registradas) los números
quedan desordenados porque la «Q» va pegada y cada monto empieza en otro lugar. Lo quiere **como en contabilidad**:
- La «Q» siempre en el mismo lugar, al inicio de la celda.
- La cifra alineada a la derecha, con `tabular`.
- Los puntos decimales, uno debajo del otro.

```
Q        1.90
Q    2,700.00
Q   10,299.97
```

Ya existe `formatCifra` en `lib/formatCurrency.ts`: da solo la cifra, sin la «Q».
Hacé un componente puro `components/erp/CifraTabla.tsx` (la «Q» a la izquierda y la cifra a la derecha, con el
negativo bien puesto) y usalo **en todas las columnas de montos de las tablas**: Compras registradas, Por pagar,
Existencias, Recomendación, Reportes, la cuenta del proveedor, Cuentas de dinero y las que encuentres. En las cifras
grandes sueltas (tarjetas de arriba) no hace falta.

## 87f. Lo que el dueño pidió además (23-dic, por llamada) — referencias en `docs/capturas/ronda16/`

Meta del dueño: **subirlo hoy para que el cliente lo revise**. Hacé primero lo que más se nota.

1. **Menos texto en todas las pantallas** (ALTO): el cliente y otras personas lo van a usar. Quitá explicaciones que
   no hacen falta; dejá títulos cortos y una frase solo donde ayude a decidir. Que se entienda qué se está haciendo
   sin leer un párrafo. Anotá en el informe los textos que quitaste.
2. **En ruta como tablero de seguimiento** (ALTO, `referencia-ruta.png` y `referencia-tablero.png`): cada pedido en
   ruta con proveedor, **fecha esperada** («llega el jueves 26», «atrasado 2 días»), qué trae y su total, y una
   acción rápida «Llamar» (enlace `tel:` si el proveedor tiene teléfono). Arriba, cifras chicas: en ruta, llegan hoy,
   atrasados. Marcar «ya llamé / viene bien / viene con problema» **no existe en la base**: dibujalo en una muestra y
   anotalo en «Pendientes para Claude».
3. **Compras al instante más rápidas** (ALTO): hoy tienen muchos pasos. Proponé (en muestra, sin tocar el hook) cómo
   hacerla en una sola pantalla: proveedor → productos → cuánto pagué hoy → Guardar, con lo demás plegado.
   Anotá qué del asistente actual sobra.
4. **Animaciones sutiles que la hagan sentir real** (MEDIO, `video-referencia-2.mp4`: iconos con movimiento suave):
   al abrir hojas, al cambiar de paso, al guardar (una marca ✓ que aparece), las cifras que suben al cargar, el
   desplegar de la barra lateral, y **iconos con micro-animación** como en el video (el ícono de cada módulo o de
   cada estado se mueve apenas al tocarlo, al cargar o al terminar). Cortas (150–300 ms), con `transition`/`animate-*` de Tailwind, y **respetando
   `motion-reduce`**. Nada que demore usar la app.
5. **Horarios con interruptores** (BAJO, `video-referencia-1.mp4`: días con un interruptor y franjas «De · A» con
   «Agregar»): es la forma a usar cuando tengamos horarios (por ejemplo, días de visita de cada proveedor). Solo
   tenelo en cuenta; no hace falta pantalla ahora.
6. **Barra lateral** (refuerza 87d, `referencia-barra-lateral.png` y `referencia-tareas.png`): grupo abierto con línea
   guía, la pantalla activa en una píldora blanca con sombra, **contadores** a la derecha (por ejemplo «Por pagar 3»,
   «En ruta 2») y la persona al pie con su nombre y correo o rol.
7. **Celular compacto** (ALTO): todo lo anterior a 375 px sin aire de sobra.
8. **Prueba de estrés** (ALTO): antes de avisar, recorré **todas** las pantallas a 375, 768, 1280 y 1600, claro y
   oscuro, con listas largas, nombres largos, montos de 7 cifras, sin datos y con error. Que el dueño no tenga que
   encontrar nada roto. Anotá lo que probaste en el informe.

## 88. Informe (obligatorio)

- Capturas en `docs/capturas/ronda16/`: antes y después de cada pantalla ajustada, a 375 y 1280.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«23. Decimosexta ronda (Aty)»**, con:
  - la tabla de 87 (pantalla · igual o ajustada · filas visibles antes → después · archivos)
  - textos cambiados
  - «Pendientes para Claude»
  - «No lo vi en pantalla»
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Decimoséptima ronda (Aty) — el Panel real, limpio, con 6 bloques

Fecha: 23-dic-2026. Claude revisó la decimosexta ronda y le corrigió tres cosas:
- las migas «Proveedores» ahora llevan a `/compras/proveedores`;
- la fila de cliente ya no deja `<dt>/<dd>` fuera de un `<dl>`;
- `CifraTabla` anuncia el monto con texto `sr-only`.

**Lo que dijo el dueño** (23-dic) sobre `/muestra-panel`: **le gusta, pero está saturada y en partes no se entiende.**
Claude investigó qué necesita el Panel: **leé completo `docs/PANEL_INVESTIGACION.md` antes de empezar**.
El dueño aprobó la propuesta de **6 bloques** (§5 de ese documento).

**Decidido** (no lo vuelvas a proponer):
- **Sin selector de fechas** en el Panel: muestra hoy y este mes. Los rangos van en Reportes.
- **Sin recordatorios, sin calendario de puntitos, sin dona por categoría y sin mini-gráficas** en las cifras.
- **Lo más vendido es de hoy**: es lo que mandan los datos.
- Cada persona ve **solo los bloques que su rol permite**. Un bloque sin datos por permiso no se pinta, y
  tampoco se pinta vacío.
- **Se quita la cuadrícula «Ir a»** de módulos del Panel: el menú y «Más» ya la cubren.

## Reglas de esta ronda (las de la decimosexta, más estas)

- **Cero rótulos técnicos en pantalla**: nada de «existe», «falta», «Dato:», «Propuesta» ni números de punto.
- **Comparaciones en quetzales y en palabras**:
  - «Q600 más que ayer a esta hora», «Q1,200 menos que el mes pasado a esta fecha».
  - El % va solo de apoyo y siempre dice contra qué compara.
- **Cada bloque dice su periodo en el título** («Ventas de hoy», «Ventas de diciembre») y tiene **un solo
  enlace** «Ver todo ›» a su pantalla.
- **Nombres completos**: productos, proveedores y cuentas no se cortan con «…»; si no caben, van en 2 líneas.
- **Montos en tablas con `CifraTabla`**. En las cifras grandes de arriba no hace falta.
- Podés tocar `src/components/erp/PanelInicio.tsx`, `src/components/erp/panel/*` y `src/lib/panelGadgets.ts`
  (solo funciones puras; los tipos de datos ya están en `src/lib/panelBloques.ts`, que no se toca). **No toques** `src/hooks/`, `src/services/`, `src/app/(erp)/panel/page.tsx`
  ni `supabase/`: los datos nuevos los conecta Claude.
- Ningún archivo pasa de 200 líneas. Componentes por props, sin consultar datos.

## 89. El Panel real con 6 bloques (ALTO)

Reemplazá el contenido de `PanelInicio.tsx` por este orden:

| # | Bloque | Datos | Si no hay |
|---|---|---|---|
| 1 | **Cifras de arriba** (3 o 4): Ventas de hoy · Dinero disponible · Recibido hoy · Por pagar | Ventas: `resumen.data.ventas`. Por pagar: `tareas.deuda_total` (y debajo, «Q… esta semana» con `pagos_semana_monto`). Dinero y Recibido: ver 90 | No se pinta la tarjeta |
| 2 | **Lo de hoy** (tareas) | `tareasDeHoy()` de `lib/panelHoy.ts`, que ya existe | «Todo al día» en una línea |
| 3 | **Ventas de diciembre** (barras por día + total del mes contra el mes pasado) | `ventas.dias`, `mes`, `mes_anterior_a_la_fecha`; reusá `BarrasDelMes.tsx` | No se pinta (sin permiso) |
| 4 | **Lo más vendido hoy** (5) | `ventas.top` | «Todavía no hay ventas hoy» |
| 5 | **Recibido hoy** (entregas, proveedor y valor) | `resumen.data.recibido` (ver 90) | «Hoy no ha llegado mercadería» |
| 6 | **Dinero disponible** (caja abierta y cada cuenta) | `resumen.data.dinero` (ver 90) | No se pinta |

**Forma:**
- **PC (≥ 1024 px):**
  - las cifras arriba en una fila;
  - debajo, **2 columnas iguales**: Lo de hoy | Ventas del mes, y luego Lo más vendido | Recibido hoy;
  - Dinero disponible va en el detalle de su cifra (al tocarla se abre) o como sexto bloque; proponé la más limpia.
- **Nada de 3 columnas ni columna lateral.** Nada de `max-w-*` con `mx-auto`. Probalo a 1600 px.
- **Celular (375 px):**
  - **la primera cifra se ve sin desplazarse**: el título va en una línea («Hoy · martes 23 de diciembre»);
  - las cifras van en una franja deslizable como `CabeceraPantalla`;
  - luego Lo de hoy, Ventas del mes, Lo más vendido y Recibido hoy.
- **Una sola cifra destacada** (Ventas de hoy) o ninguna.
- Carga (esqueleto con la misma forma), error con «Reintentar» y vacío, en cada bloque.

**Reusá** `TareasDeHoy`, `VentasDeHoy`, `BarrasDelMes` y lo que sirva de `TarjetasCifrasPanel` y `TablasPanelMuestra`.
**Borrá** lo que quede sin uso.

## 90. Los datos nuevos ya llegan (ALTO)

Claude ya corrió el SQL 46 y conectó los datos: **`resumen.data` ya trae `dinero`, `recibido` y `preferencia`**, y
`tareas` trae `deuda_total` y `fiado_total`. Los tipos están en **`src/lib/panelBloques.ts`**: usalos tal cual y no
los vuelvas a definir. En `lib/panelGadgets.ts` borrá `GADGETS_PANEL` y los rótulos `existe`/`falta`.

| Dato | Tipo | Llega `null` cuando |
|---|---|---|
| `resumen.data.dinero` | `DineroPanel`: `total`, `cajaAbierta` (`{ nombre, esperado }` o `null`) y `cuentas[]` (`id`, `nombre`, `tipo`, `saldo`) | el rol no ve Cuentas y bancos |
| `resumen.data.recibido` | `RecibidoPanel`: `total`, `cantidad` y `entregas[]` (hasta 5: `proveedor`, `numero`, `valor`) | el rol no recibe mercadería |
| `resumen.data.preferencia` | `PreferenciaPanel`: `orden` y `ocultos` (`ClaveBloquePanel[]`) | la persona nunca ajustó el Panel |
| `tareas.deuda_total` / `tareas.fiado_total` | número | el rol no paga o no cobra (la clave no viene) |

**Con `null`, el bloque y su cifra no se pintan.** Datos reales de hoy, para que pruebes:
- dinero Q86,028.84 en 2 cuentas;
- Caja 1 abierta con Q1,401.20 esperados;
- recibido hoy Q0 (la última entrega fue el 17-dic);
- por pagar Q5,299.97 y fiado Q192.00.

**Ojo, que confunde:** la cuenta «Cajón» dice Q2,911.20 (su saldo en el libro) y el turno abierto espera Q1,401.20
(el efectivo de este turno). Son dos cosas distintas. En el bloque de dinero:
- la caja abierta va en su propio renglón: «Caja 1 · turno abierto · Q1,401.20 en efectivo»;
- las cuentas van debajo, con su saldo.

No las sumes ni pongas una al lado de la otra como si fueran lo mismo.

`PanelInicio` recibe además `onCambiarPreferencia?: (p: PreferenciaPanel) => void`. **Claude lo conecta** en
`app/(erp)/panel/page.tsx` con `useGuardarPreferenciaPanel` cuando termines (vos no tocás ese archivo).

Para ver casos que hoy no hay en la base, usá **`/muestra-panel`**:
- quitá las pestañas viejas del Panel;
- mostrá el `PanelInicio` nuevo con datos inventados del mismo tipo: montos de 7 cifras, nombres largos y
  5 entregas recibidas;
- agregá un selector para verlo como **Dueño, Cajero y Bodega** (qué partes llegan `null` en cada caso) y en
  carga, vacío y error;
- dejá las pestañas «En ruta seguimiento» y «Compra rápida» como están;
- quitá los rótulos «Muestra temporal · Ronda 16» y los números de punto.

## 91. Ajustar panel, sencillo (MEDIO)

- Botón «Ajustar» arriba a la derecha.
- En modo ajustar, cada bloque muestra:
  - **ocultar o mostrar**;
  - **subir y bajar**, con teclado y con `aria-label` claros («Subir Lo más vendido»);
  - **«Listo»** sale del modo.
- Los ocultos se ven en una fila «Ocultos: … (Mostrar)» solo mientras se ajusta.
- El estado vive en `PanelInicio` con `useState` a partir de `preferencia`, y avisa con
  `onCambiarPreferencia?: (p: PreferenciaPanel) => void`. **Guardarlo por persona es de Claude.**

## 92. Prueba de estrés (ALTO)

- Probá a **375, 768, 1280 y 1600**, en claro y en oscuro, en `/panel` (datos reales) y en `/muestra-panel`
  (Dueño, Cajero y Bodega).
- Casos:
  - montos de 7 cifras;
  - 5 productos con nombres largos;
  - sin ventas hoy;
  - sin tareas;
  - error.
- **Medí**:
  - cuánto hay que desplazarse en celular para ver la primera cifra (meta: 0);
  - cuántos bloques se ven a 1280 × 800 sin desplazarse.
- Teclado: Tab recorre los bloques y Ajustar, y el foco se ve.

## 93. Informe (obligatorio)

- Capturas en `docs/capturas/ronda17/`:
  - `/panel` antes y después, a 375 y 1280;
  - `/muestra-panel` como Dueño, Cajero y Bodega a 1280;
  - el modo Ajustar.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«24. Decimoséptima ronda (Aty)»**, con:
  - qué hiciste y en qué archivos;
  - las medidas del punto 92;
  - los textos del Panel (antes → después);
  - «Pendientes para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Decimoctava ronda (Aty) — las sugerencias de compra dentro de Nueva compra y Nuevo pedido

**Cómo quedó la ronda 17** (revisada por Claude, commit `501c94c`, ya en GitHub): el Panel de 6 bloques quedó muy
bien. Claude cambió tres cosas:
- el título del Panel ya no se corta en celular: la fecha baja a una segunda línea;
- la frase dice «Sin ventas ayer a esta hora para comparar» (sin «en»);
- **«Ajustar» ya se guarda por persona**: se probó ocultando un bloque y recargando.

**Lo que pidió el dueño** (23-dic): las sugerencias de compra tienen que salir **dentro de Nueva compra y de Nuevo
pedido**, apenas se elige el proveedor. Ahí se ve lo que se le compra a ese proveedor y está agotado o por acabarse,
con la cantidad según lo vendido. Hoy eso vive aparte, en «Recomendación de compras» (`/compras/que-comprar`), y
casi nadie llega a esa pantalla.

**Decidido** (no lo vuelvas a proponer):
- **Solo en Nueva compra** (`/compras/directa`) **y en Nuevo pedido** (`/compras/pedidos/nuevo`). En «Recibir
  mercadería» no van: lo que llega lo manda el pedido.
- **No se borra** «Recomendación de compras» en esta ronda. El dueño decide al ver esto funcionando.
- **No toques `/muestra-panel`**: guarda las propuestas de En ruta y Compra rápida, que el dueño aún no decide.

## Reglas de esta ronda (las de la decimoséptima, más estas)

- **Los datos ya están listos** (Claude): `useSugerenciasProveedor(companyId, proveedorId, datos, forma)` en
  `src/hooks/useSugerenciasProveedor.ts`. Devuelve:
  - `items`: los productos de **ese proveedor**, agotados primero, sin los que ya están en la lista
    (`ProductoRecomendado` de `lib/recomendacionCompras.ts`);
  - `isLoading` y `error`;
  - `agregar(items)`: los pone en la lista **con la cantidad sugerida**, en la presentación más grande y con el
    costo de la última compra. Sirve para uno o para todos.
- Podés tocar:
  - `src/components/erp/compras/recepcion/*` y `src/components/erp/compras/pedidos/*`;
  - un componente nuevo en `src/components/erp/compras/sugerencias/`;
  - `src/app/(erp)/compras/directa/page.tsx` y `src/app/(erp)/compras/pedidos/nuevo/page.tsx`, **solo para llamar
    `useSugerenciasProveedor` y pasar el resultado por props**.
- **No toques** `src/hooks/`, `src/services/`, `src/lib/recomendacionCompras.ts`, `src/lib/armarRecomendacion.ts`
  ni `supabase/`.
- **Las sugerencias nunca frenan la compra**: mientras cargan no se ve nada (o una línea chica), y si fallan el
  bloque no se pinta. El paso «Productos» se usa igual que hoy.
- Ningún archivo pasa de 200 líneas. Montos con `CifraTabla` en listas; textos con voseo y sin rótulos técnicos.

## 94. «Se está acabando» dentro del paso Productos (ALTO)

En el paso **Productos** (`PasoProductosRecepcion`, que comparten la compra y el pedido), **arriba del buscador**,
un bloque que se pinta solo si hay sugerencias:

- **Título** corto con el proveedor: «Se te está acabando · de Distribuidora La Paz». A la derecha, el botón
  **«Agregar todo»**.
- **Cada fila** lleva:
  - el nombre completo (en 2 líneas si no cabe, sin «…»);
  - una línea gris con lo que queda: «Agotado», o «Quedan 4 · alcanza 2 días», o «Quedan 6, el mínimo es 10»;
  - la cantidad sugerida en su presentación («2 cajas»);
  - el costo de la última compra con `CifraTabla`;
  - el botón **«Agregar»**.
- **Agotados primero**, y se marcan en dorado (nunca en rojo).
- **Al agregar, la fila desaparece** del bloque (el hook ya la quita) y el producto aparece en la lista de abajo con
  su cantidad, que se puede cambiar como cualquier otra.
- **Con muchas sugerencias**, se ven 5 y abajo «Ver 7 más». El bloque **se puede plegar**, y queda plegado si la
  persona lo pliega.
- **Celular (375 px)**: el bloque no puede tapar el buscador. Si hay más de 3 sugerencias, empieza plegado y
  muestra solo «Se te está acabando · 8 productos ›».

Si venís desde «Recomendación de compras» con productos ya elegidos, esos ya están en la lista: el bloque muestra
solo lo que falta.

## 95. El resto del flujo (MEDIO)

- **Nuevo pedido**: en el paso «Revisar», si quedó algo agotado de ese proveedor sin pedir, mostrá una línea gris:
  «Quedaron 3 agotados sin pedir · Agregar». No es obligatorio pedirlos.
- **Nueva compra**: lo mismo en «Revisar».
- **Cambio de proveedor**: si la persona vuelve y cambia de proveedor, las sugerencias pasan a ser las del nuevo.
  Lo ya agregado se queda.

## 96. Prueba de estrés (ALTO)

- Probá a **375, 768, 1280 y 1600**, en claro y en oscuro, en Nueva compra y en Nuevo pedido.
- Casos:
  - un proveedor **sin** sugerencias (el bloque no aparece);
  - uno con **muchas** (buscá en la base el que más tenga);
  - nombres largos;
  - «Agregar todo» y luego cambiar una cantidad;
  - llegar desde «Recomendación de compras» con productos.
- **No guardes** ninguna compra ni pedido real: llegá hasta «Revisar» y salí.
- Teclado: Tab llega a «Agregar», «Agregar todo» y «Ver más», y el foco se ve.

## 97. Informe (obligatorio)

- Capturas en `docs/capturas/ronda18/`: Nueva compra y Nuevo pedido con sugerencias, a 375 y 1280, una en oscuro
  y el bloque plegado en celular.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«25. Decimoctava ronda (Aty)»**, con:
  - qué hiciste y en qué archivos;
  - los casos del punto 96 y qué viste;
  - «Pendientes para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Decimonovena ronda (Aty) — Compras en menos pasos y el ticket del pedido

**Cómo quedó la ronda 18** (revisada por Claude, commit `2ce7975`, ya en GitHub): «Se te está acabando» funciona en
Nueva compra y Nuevo pedido. Claude cambió tres cosas:
- la fila muestra el total de la línea («2 fardos · Q176.00»), no el precio de uno;
- las sugerencias usan el inventario y los proveedores que la pantalla ya cargó, sin pedirlos otra vez;
- el bloque arranca igual en el servidor y en el navegador.

**Lo que dijo el dueño** (23-dic): **«las compras se volvieron complejas, ya hay muchos pasos»**. Quiere un módulo
sencillo, con pasos simplificados, **que mantenga el orden: pedir → llega → pagar**. También quiere mandarle al
proveedor **un ticket** del pedido, además del mensaje de WhatsApp.

**Así está hoy** (contado en el código):

| Momento | Pantalla | Pasos |
|---|---|---|
| Pedir | Nuevo pedido | Proveedor → Cuándo → Productos → Revisar → Mandar |
| Llega | En ruta → Recibir mercadería | Proveedor → Dónde → Productos → Revisar |
| Pagar | Registrar compra | Elegir la entrega → Documento → Pago |
| Compra en el momento | Nueva compra | Tipo → Proveedor → Dónde → Productos → Pago → Revisar |

Un pedido, desde que se pide hasta que se paga, pasa por **unos 10 pasos en 3 pantallas**, y el menú de Compras
tiene 6 entradas.

**Decidido con el dueño** (no lo vuelvas a proponer):
- **Pedir o comprar: 2 pasos.** «Armar» (proveedor y productos juntos) y «Confirmar» (resumen con lo demás ya
  puesto y que se puede cambiar).
- **Una sola entrada «Comprar».** Al entrar pregunta «¿Ya lo tenés o va en camino?». Nueva compra y Nuevo pedido
  pasan a ser la misma pantalla.
- **Recibir: «Llegó todo» en un toque** desde En ruta. «Llegó distinto» abre la lista para corregir. Al final, «¿Ya
  le pagaste?».
- **Menú de Compras con 3 entradas:** Comprar · En ruta · Resumen. La Recomendación vive dentro de Comprar como
  sugerencias.
- **Ticket en imagen** del pedido, sin precios salvo que la persona los encienda.
- **Lo que ya guarda la base no cambia**: pedido, recepción, compra y pago se siguen guardando igual. Lo que cambia
  es cuántas pantallas y pasos ve la persona.

## Reglas de esta ronda (las de la decimoctava, más estas)

- **El punto 98 ya está hecho por Claude** (23-dic): abajo está la tabla de lo que podés usar.
- Podés tocar:
  - `src/components/erp/compras/**` (y crear carpetas nuevas ahí);
  - `src/components/erp/gruposNavErp.ts` (solo el grupo Compras);
  - las páginas de `src/app/(erp)/compras/**`, **solo para usar los hooks que deje Claude y pasar props**.
- **No toques** `src/hooks/`, `src/services/`, `src/lib/` (salvo funciones puras de texto nuevas) ni `supabase/`.
  Si te falta un dato, anotalo en «Pendientes para Claude».
- **Las rutas viejas siguen funcionando**: alguien puede tener guardado `/compras/directa` o un enlace de WhatsApp.
- **Menos texto**: un título corto por paso, sin párrafos de ayuda. Lo que se puede deducir no se pregunta.
- Ningún archivo pasa de 200 líneas. Componentes por props, sin consultar datos. Voseo; montos con `CifraTabla`.

## 98. Lo que deja Claude antes (no es tuyo)

- **Pasos nuevos** en los hooks:
  - comprar o pedir: `armar` → `confirmar`;
  - recibir un pedido: `confirmar` directo con lo pedido («Llegó todo») o `armar` → `confirmar` («Llegó distinto»).
- **Valores ya puestos** en «Confirmar»:
  - **cuándo llega**: el próximo día de visita del proveedor;
  - **dónde se guarda**: la última ubicación usada en una compra;
  - **cómo se paga**: de contado o a crédito según los días de crédito del proveedor.
- **Pago al recibir**: al confirmar una recepción, guardar también la compra y el pago, como ya lo hace Nueva compra.
- **El ticket**: la función que convierte tu dibujo del ticket (punto 102) en imagen y lo comparte (en celular) o lo
  descarga (en PC).

### ✅ Hecho por Claude (23-dic) — lo que podés usar

Las pantallas de hoy siguen igual (usan los pasos largos por defecto). Para las nuevas:

| Para | Usá | Notas |
|---|---|---|
| **Comprar · «Ya lo tengo»** | `useRecepcion(companyId, datos, proveedores, null, proveedorInicial, PASOS_ARMAR_CONFIRMAR)` + `useCompraDirecta` como hoy en `compras/directa/page.tsx` | `forma.actual` es `'armar'` o `'confirmar'`. **`forma.final`** dice si es el paso que guarda (usalo en vez de `actual === 'revisar'`). En la página, `useSugeridosAlLlegar(forma.actual === 'armar' && Boolean(forma.proveedorId), …)` y `if (!forma.final) forma.seguir()`. El documento y el pago ya vienen puestos según el proveedor (`compra.doc.modalidad`: `'credito'` si tiene días de crédito, si no `'contado'`). |
| **Comprar · «Va en camino»** | `usePedidoNuevo(companyId, datos, proveedores, inicial, sugeridos, PASOS_PEDIDO_CORTO)` | Pasos `'armar'` y `'confirmar'`; `forma.final` igual. `forma.llega` ya trae la fecha sugerida por el proveedor (`forma.elegirFecha` la cambia). |
| **«Dónde se guarda»** | `forma.ubicacionId` / `forma.elegirUbicacion(id)` | Ya viene puesta: **la de la última compra** (probado: Tienda). Si no hay compras, la única que exista. Mostrala como renglón «Se guarda en Tienda» que se toca para cambiar. |
| **«Llegó todo»** | `/compras/recibir?pedido=ID` con `useRecepcion(…, pedido, '', PASOS_LLEGO_TODO)` | Un solo paso: `'confirmar'`, con proveedor y líneas del pedido ya puestos. |
| **«Llegó distinto»** | lo mismo con `PASOS_ARMAR_CONFIRMAR` | Empieza en Armar con lo pedido. Pasá en la dirección algo como `&distinto=1` para elegir los pasos. |
| **«¿Ya le pagaste?» al recibir** | `useRecibirYPagar(companyId, forma, proveedor, puedePagar)` (`hooks/useRecibirYPagar.ts`) | `puedePagar = facturaCompras(esDueno, roles)`. Si es `false` (Bodeguero), `r.compra` es `null`: no muestres la pregunta. `await r.guardar()` devuelve `'recibido'`, `'pagada'`, `'parcial'`, `'credito'` o `null` (falló: mostrá `r.error`). Para la pregunta: `r.compra.doc.modalidad` y `r.compra.cambiar({ modalidad })`; cuenta: `r.compra.pago` / `r.compra.cambiarPago`. |
| **Ticket** | `const t = useCompartirTicket('Pedido PE-000007')` (`hooks/useCompartirTicket.ts`) | Poné `ref={t.ref}` en el `<svg>` de `TicketPedido` y `onClick={() => void t.mandar()}` en «Mandar ticket». `t.enviando`, `t.error`, `t.resultado` (`'compartido'` o `'bajado'`: en PC avisá «Quedó en Descargas, adjuntalo en WhatsApp»). |

**Ojo con el ticket:** se convierte en imagen fuera de la página, así que **las clases de Tailwind no llegan**.
Colores, letra y tamaños van como atributos del SVG (`fill`, `font-family="Outfit, Arial, sans-serif"`,
`font-size`), con los colores de `src/styles/tokens.ts`. Usá `viewBox` con el ancho del ticket y el alto según las
líneas. El ticket siempre es claro, también en modo oscuro.

Los títulos de los pasos nuevos ya existen: `TITULO_PASO_RECEPCION.armar/confirmar` (`lib/recepcion.ts`) y en
`AsistentePedido.tsx`. Todo esto está en `lib/pasosCompra.ts`, `hooks/useRecepcion.ts`, `hooks/usePedidoNuevo.ts`,
`hooks/useRecibirYPagar.ts`, `hooks/useCompartirTicket.ts` y `lib/imagenSvg.ts`.

## 99. «Comprar»: Armar y Confirmar (ALTO)

**Al entrar:** dos tarjetas grandes, «Ya lo tengo» (compra en el momento) y «Va en camino» (pedido). Un toque y
pasás a Armar. Si llegás desde una sugerencia o un enlace, esta pregunta se salta.

**Paso 1 · Armar**, en una sola pantalla:
- **Arriba, el proveedor**: chips con los 4 más usados y un buscador «Otro proveedor». Al elegirlo, el chip queda
  marcado y se puede cambiar sin salir.
- **Debajo, los productos**: el bloque «Se te está acabando» de la ronda 18, el buscador y la lista.
- **Barra de abajo fija**: «3 productos · Q1,468.80» y el botón «Seguir».

**Paso 2 · Confirmar**, un resumen corto con renglones que se tocan para cambiar:
- «Llega el **miércoles 30**» (solo pedido) · «Se guarda en **Bodega**» · «Pago **de contado · Cajón**» o «**A crédito,
  30 días**» · «Documento: **Factura**» (solo compra en el momento);
- la lista de productos plegada en una línea («3 productos · ver»);
- el total grande y un botón: «Guardar y pagar Q1,468.80», «Guardar a crédito» o «Guardar pedido».

**Celular (375 px):** los chips de proveedor van en una franja deslizable, la barra de abajo no tapa el menú
píldora, y «Confirmar» cabe en una pantalla sin la lista desplegada.

## 100. En ruta y «Llegó todo» (ALTO)

- Cada pedido de En ruta lleva dos botones: **«Llegó todo»** (principal) y **«Llegó distinto»**.
- **«Llegó todo»** abre directo «Confirmar» con lo pedido, dónde se guarda y «¿Ya le pagaste?» (Sí, de contado · A
  crédito). Un toque en «Guardar» y listo.
- **«Llegó distinto»** abre Armar con lo pedido ya puesto, para corregir cantidades, quitar o agregar.
- «Recibir mercadería» sin pedido (lo que llegó sin pedirlo) queda como «Ya lo tengo» dentro de Comprar.

## 101. Menú y pantallas que sobran (MEDIO)

- **Grupo Compras**: Comprar · En ruta · Resumen.
- **Pedidos a proveedores**: la lista y el calendario pasan a ser una pestaña de Resumen («Pedidos»).
- **Recomendación de compras** y **Recibir mercadería** salen del menú. Sus rutas siguen abriendo (no las borres).
- El grupo Proveedores no cambia.

## 102. El ticket del pedido (ALTO)

- **Diseñá el ticket** como un componente SVG puro, `TicketPedido.tsx`, que reciba por props:
  - negocio, número de pedido, fecha y proveedor;
  - las líneas (cantidad, presentación y producto);
  - el día en que se espera;
  - `conPrecios` (si va encendido: precio por línea y total).
- Ancho de ticket (como de impresora de 80 mm), letra grande y legible en el celular del proveedor, la marca de EVI
  discreta abajo, colores de `tokens.ts`. Sin fotos ni logos externos.
- En la hoja «Pedido guardado: mandalo» agregá:
  - el botón **«Mandar ticket»** junto a «Copiar» y «Abrir WhatsApp»;
  - el interruptor **«Con precios»** (apagado);
  - una vista chica del ticket.
- Claude conecta la imagen y el compartir (punto 98).

## 103. Prueba de estrés (ALTO)

- Probá a **375, 768, 1280 y 1600**, en claro y oscuro: Comprar («Ya lo tengo» y «Va en camino»), En ruta con
  «Llegó todo» y «Llegó distinto», y el ticket.
- Casos:
  - un proveedor de contado y uno a crédito;
  - un pedido de 1 producto y uno de 15;
  - nombres largos en el ticket;
  - cambiar el proveedor en Armar con productos ya puestos.
- **Contá los toques** de punta a punta (antes → después) para: una compra en el momento de 2 productos, un pedido
  de 2 productos y recibir ese pedido completo.
- **No guardes** compras, pedidos ni recepciones reales: llegá a «Confirmar» y salí.

## 104. Informe (obligatorio)

- Capturas en `docs/capturas/ronda19/`: Comprar (las dos tarjetas, Armar y Confirmar), En ruta con «Llegó todo», el
  menú nuevo y el ticket con y sin precios, a 375 y 1280.
- En `docs/ERP_CAMBIOS_SESION.md`, sección **«26. Decimonovena ronda (Aty)»**, con:
  - qué hiciste y en qué archivos;
  - la tabla de toques antes → después del punto 103;
  - «Pendientes para Claude» y «No lo vi en pantalla».
- `npm run lint` y `npx tsc --noEmit` en verde. No hagas commit. Avisale al dueño para que Claude lo revise.

---

# Para Aty: la portada nueva y dónde estamos (26-dic-2026, escribe Claude)

El dueño pidió que veas lo que hice. Ya vi que estás trabajando sobre la portada: seguí vos, **no toco esos archivos**
hasta que él avise.

## Qué pidió el dueño

La página de `/` hablaba de eventos y finanzas personales. Pidió una que muestre EVI, con su video de referencia:
`docs/referencias/11-video-portada.mp4` (solo en esta computadora). De ahí tomé el objeto al centro que se transforma
al bajar, las palabras enormes, las tarjetas flotando y el poco texto.

## Cómo está armada

| Archivo | Qué hace |
|---|---|
| `src/lib/escenaPortada.ts` | El guion: posición de cada pieza en `t` (0 comprar, 1 controlar, 2 vender, 3 decidir). La animación se cambia aquí |
| `src/hooks/useEscenaPortada.ts` | Lee el desplazamiento y mueve las piezas `[data-pieza]` sin repintar React |
| `src/components/landing/escena/` | El dibujo: `Mercaderia`, `CajaAbierta`, `TerminalYTicket`, `TableroGanancia`; `EscenaPortada` los ordena por capas |
| `src/components/landing/Recorrido.tsx` | La sección fija y las palabras de cada paso |
| `Hero.tsx`, `Modulos.tsx`, `Cierre.tsx`, `LandingHeader.tsx` | Inicio, módulos, cierre y barra de arriba |

## Lo que hay que cuidar

- `useRecorrido.ts` es **otro** hook: el de la guía de inicio del ERP. No lo cambies ni uses ese nombre.
- Los fondos de la portada son siempre claros. Sobre ellos usá `text-primary-dark`, no `text-primary`: en modo oscuro
  `text-primary` se vuelve celeste y no se lee.
- `<Degradados />` va una sola vez, en `page.tsx`.
- Quité `TelemetriaLanding` (la tabla `analytics_events` no existe y daba error en cada visita), los planes y la lista
  de espera. No los vuelvas a poner.
- Solo se promete lo que EVI ya hace.

## Lo que vi en tu avance (leí el código y vi el inicio a 1440 px, nada más)

Tipos y lint sin errores. Faltan estas cosas:

1. **Funciones de más de 40 líneas** (aviso de lint): `PanelRubro` en `RubrosShowcase.tsx` (63) y `useEscenaPortada` (47).
   `RubrosShowcase.tsx` ya tiene 195 líneas: dividilo.
2. **Calzado:** el texto promete tallas, colores y variantes con código propio, pero hoy **no se pueden crear** (ver el
   comentario de `src/types/catalogo.ts`). Quitá ese rubro o escribí solo lo que ya funciona.
3. **Inicio en teléfono:** ahora lleva etiqueta, dos botones, enlace y dos fichas sobre la gatita. Revisalo a 375×667
   para que nada la tape. El dueño prefiere poco texto.
4. **Pestañas de rubros:** al usar las flechas cambia el panel, pero el foco se queda en la pestaña anterior.
5. **Etiquetas pequeñas** de 10 y 11 px: confirmá que se lean en teléfono.

## Al terminar

- Mirala a 375, 768, 1366×660, 1440 y 1600, en claro y oscuro, y con «reducir movimiento».
- `npm run lint` y `npx tsc --noEmit` en verde, **sin avisos**. Sin commit y sin instalar dependencias.
- Informe en `docs/ERP_CAMBIOS_SESION.md`, sección «Portada (Aty)». Avisale al dueño para que Claude lo revise.

## Pendiente de Claude (no es tuyo)

- **Acceso:** `src/middleware.ts` deja abrir pantallas privadas si la dirección termina como imagen (`/clientes/x.png`).
- **Next.js 16:** está hecho en la rama `claude/brave-kowalevski-a85e3f`, sin unir. No actualices paquetes aquí.
- EVI está publicado en https://evi-murex.vercel.app desde `main`, todavía con la portada anterior.
