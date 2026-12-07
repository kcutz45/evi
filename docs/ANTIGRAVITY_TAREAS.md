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
