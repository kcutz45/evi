# Tareas para Antigravity — arreglos visuales del ERP

Rama `erp/punto-venta`. Fecha: 7-dic-2026. Las escribió Claude después de revisar tus
pantallas en celular (375 px), tablet (768 px) y PC (1024 px). Las pantallas quedaron bien;
esto es lo que falta pulir.

## Antes de empezar

- Leé `AGENTS.md` y respetá sus reglas. Las más importantes aquí:
  - archivos de hasta 200 líneas: si uno se pasa, dividilo;
  - funciones de hasta 40 líneas;
  - sin `style` en línea y sin colores hex: solo clases de Tailwind y `src/styles/tokens.ts`;
  - textos con voseo: «ingresá», «revisá», «confirmá».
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
