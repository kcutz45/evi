# Punto de venta y caja — diseño (Fase 4)

Hoy `/vender` y `/caja` dicen «Módulo en construcción». La base ya tiene casi todo: tablas en
`05_dinero.sql` (`cash_registers`, `cash_sessions`, `cash_counts`, `cash_movements`) y `07_ventas.sql`
(`sales`, `sale_lines`…), y funciones en `10_rpc_ventas_caja.sql`. Cada empresa nace con **«Caja 1»**
(cajón «Cajón», sale de la Tienda), lista **«Público»** y cliente **«Consumidor final» (CF)** (`13_arranque.sql`).

Este documento dice qué hace cada pantalla y qué falta en la base, para revisarlo **antes de programar**.

## Lo que ya hace la base (no se reescribe)

| Función | Qué recibe | Qué hace |
|---|---|---|
| `open_cash_session(empresa, caja, denominaciones)` | `{"200":2,"0.25":8}` | Abre el turno con ese fondo. Una sola caja abierta a la vez |
| `confirm_sale(empresa, llave, payload)` | líneas, pagos, cliente, `expected_total` | Valida precio de lista, saca existencias, cobra y hace el asiento. Número `V-…` |
| `void_sale(empresa, venta, motivo)` | motivo obligatorio | Solo ventas del turno **abierto**; devuelve la mercadería y anula los pagos |
| `register_cash_movement(empresa, llave, payload)` | entrada, salida o retiro a bóveda, con motivo | Mueve efectivo del cajón que no es venta |
| `close_cash_session(empresa, turno, denominaciones)` | conteo por billetes y monedas | **Cierre a ciegas**: guarda el conteo y recién entonces dice lo esperado y la diferencia |
| `review_cash_session(empresa, turno)` | — | **Cuadre**: lo hace otra persona; la diferencia va al libro como «Diferencias de caja» |

Reglas que la base ya cuida: el precio cobrado nunca pasa del de lista; descuentos sobre el límite del rol
y ventas bajo costo piden aprobación; el efectivo solo entra al cajón de esa caja; el vuelto no se guarda
como pago; CF no puede quedar debiendo; la misma llave no cobra dos veces (doble toque).

## Pantallas

### 1. Caja (`/caja`)
- Si no hay turno abierto: tarjeta grande **«Abrir caja»** → ventana de **conteo por denominaciones**
  (Q200 … Q0.05, con `+`/`−` y el total grande, «Q500.00 de fondo»). Al guardar, va directo a `/vender`.
- Con turno abierto: cabecera compacta (`CabeceraPantalla`) con **Ventas del turno**, **efectivo**,
  **tarjeta**, **transferencia** y **número de ventas**; lista de ventas del turno (número, hora, total,
  forma de pago) con «Anular»; botones **«Sacar o meter efectivo»** y **«Cerrar caja»**.
- **Cierre a ciegas**: quien abrió el turno ve solo cuántas ventas y el total; el fondo, lo cobrado por forma de
  pago y las entradas/salidas (con lo que se suma el esperado) los ve el Dueño, o quien cuadra y no abrió.

### 2. Vender (`/vender`) — la pantalla que más se usa
- Sin turno abierto → «Abrí la caja para vender» con botón a `/caja`.
- **PC** (≥ 1024 px): a la izquierda el buscador arriba y el **ticket** (líneas); a la derecha, fijo, el
  **total grande** y «Cobrar». **Celular**: una columna, total y «Cobrar» pegados abajo.
- **Buscador siempre con el foco**: el lector de código «escribe» y da Enter → agrega 1 de esa
  presentación (un código ya dice si es unidad, fardo o caja). Escribiendo texto → lista con flechas y Enter.
  Si el mismo producto ya está, **suma** cantidad en vez de repetir la línea.
- Cada línea: nombre · presentación, cantidad con `−`/`+` (y se puede escribir), precio, subtotal,
  quitar (pide confirmación). Cambiar la presentación desde la línea (unidad ↔ fardo).
- **Precio**: el de la lista del cliente con **escalas** (12 unidades = precio de docena); al cambiar la
  cantidad se recalcula solo. Bajar el precio a mano = descuento (aviso dorado si pasa el límite).
- Teclas: `F2` buscar, `F4` cliente, `F9` cobrar, `Supr` quitar línea, `Esc` cerrar ventana.
- Cliente: por defecto **Consumidor final**; «Cliente» abre buscador por NIT o nombre (para factura o crédito).

### 3. Cobrar (ventana emergente `Hoja`)
1. Total grande arriba.
2. Forma de pago: **Efectivo** (recibido → **vuelto** grande en menta, botones rápidos Q50/Q100/Q200/exacto),
   **Tarjeta** (a qué banco cae y referencia), **Transferencia** (banco y número), **Mixto** (varias
   formas que suman el total).
3. «Cobrar Q125.50» → resultado en la misma ventana: **«Venta V-000123 · Vuelto Q24.50»**, botones
   «Imprimir ticket» y «Nueva venta» (Enter). El ticket se vacía y el buscador recupera el foco.
- Si el servidor rechaza (sin existencia, precio, caja cerrada), el ticket **no se pierde** y se dice qué
  línea falló.

### 4. Ticket
- Impresión del navegador en tamaño ticket (80 mm): empresa, NIT, fecha, número `V-…`, líneas, total,
  recibido y vuelto. **No es factura**: la factura electrónica (FEL) es otra fase.

### 5. Cerrar caja (ventana, 3 pasos)
1. **Contá el efectivo** por denominaciones (sin ver lo esperado).
2. Confirmar «¿Contaste Q1,240.00?».
3. Resultado: esperado, contado y diferencia — **«Cuadra»** en menta, **«Faltan Q10.00»** o
   **«Sobran Q5.00»** en dorado. El turno queda cerrado.

### 6. Anular venta (ventana desde la lista del turno)
- Muestra la venta, pide **motivo** (obligatorio) y confirma. Solo del turno abierto; si ya cerró, el texto
  dice que eso será una devolución (fase siguiente).

## Lo que falta en la base (SQL 31, pasa por `database-reviewer`)

1. **Buscar para vender** (`pos_lookup`): por código exacto o por texto, devuelve presentación, variante,
   nombre, existencia en la ubicación de la caja y precio de lista (con sus escalas) en **una sola llamada**,
   para que el lector sea rápido.
2. **Estado de la caja** (`cash_session_summary`): turno abierto de la caja, ventas del turno y totales por
   forma de pago, **sin** el efectivo esperado.
3. **Cuadre del dueño**: permitir que el dueño cuadre su propia caja (ver decisión 1).

## Programación por partes (una entrega cada una)

| Parte | Contenido |
|---|---|
| A | SQL 31 + `services/erp/ventaService.ts` y `cajaService.ts` — **hecho** |
| B | `/caja`: abrir caja con denominaciones y resumen del turno — **hecho** |
| C | `/vender`: buscador con lector, ticket, escalas, cobro **solo en efectivo** con vuelto — **hecho** |
| D | Tarjeta, transferencia y mixto; cliente con NIT |
| E | Cerrar caja a ciegas, cuadre, sacar/meter efectivo |
| F | Anular venta, ticket impreso |

## Decisiones (tomadas con el dueño el 3 de diciembre de 2026)

1. **Cuadre**: un cajero nunca cuadra su propia caja, pero **el dueño sí puede** cuadrar la suya, con
   confirmación y registro en auditoría. Hay que cambiar en SQL 31 la regla de `review_cash_session` y la
   restricción `cash_sessions_reviewer` de la tabla.
2. **Sin existencia: se bloquea**. Se mantiene `EXISTENCIA_INSUFICIENTE`; la pantalla dice qué producto
   falta y, si es el dueño o gerente, ofrece «Ajustar existencia» (pantalla de ajustes que ya existe).
3. **Una sola caja**: se usa «Caja 1» directo, sin preguntar al abrir. Varias cajas, más adelante.
4. Pagos con tarjeta o transferencia: se elige la cuenta de banco de `/caja/cuentas`; si no hay ninguna,
   esas formas de pago aparecen deshabilitadas con «Agregá una cuenta de banco». **Nunca** caen al cajón.
5. **Monedas**: se cuentan billetes de Q200 a Q1 y monedas de Q0.50, Q0.25, Q0.10 y Q0.05, siempre escritas así
   (nunca «50 ¢»). **No se usa la moneda de 1 centavo** (4 de diciembre de 2026).
6. **Conteo de caja**: ventana ancha en PC con tarjetas. Celular: se toca el billete una vez por cada uno. PC: se
   escribe la cantidad y Tab pasa al siguiente (solo los campos entran en el Tab; ↑ ↓ suman o restan). Cada
   tarjeta tiene también «−» y «+». Total y botón fijos abajo, en grande. Antes de abrir, resumen en columna de
   contabilidad: «11 × Q100 · Q · 1,100.00», cifras alineadas a la derecha y el total remarcado al final.
