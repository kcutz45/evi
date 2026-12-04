# Pedidos a proveedores y calendario — diseño

Hoy el ERP solo **recibe** (llegó el camión) y **registra** (el papel). Falta el paso de antes: **pedir**.
Las tablas ya existen desde `06_compras.sql` (`purchase_orders`, `purchase_order_lines` con
`expected_date` y `qty_received`), pero no hay funciones ni pantallas.

Decidido con el dueño (3 de diciembre de 2026): en Deposito Kandy se pide de las tres formas
(preventista que pasa ciertos días, llamada o WhatsApp, y compra directa en el mercado), y se quieren
las cuatro ayudas: días de cada proveedor, sugerir qué pedir, recibir contra el pedido y mandar el
pedido.

## Cómo pide cada proveedor

| Forma | Ejemplo | Qué hace EVI |
|---|---|---|
| Preventista | Pasa el martes, entrega el jueves | Martes: «Hoy pasa X, prepará el pedido». Jueves: «Hoy llega X» |
| Llamada o WhatsApp | Cuando falta algo | Sugiere el pedido y arma el mensaje para WhatsApp |
| Mercado o mayorista | Se va a comprar sin pedido | Sin pedido: el flujo de hoy (recibir + registrar) |

## Pasos (una entrega cada uno)

### A. Días de cada proveedor (SQL + ficha del proveedor) — hecho (SQL 29)
- Proveedor: forma de pedir (`preventista`, `mensaje`, `mercado`), días de pedido, cuántos días después
  llega y cada cuántas semanas. Para WhatsApp se usa el teléfono que ya tiene.
- Pantalla `/compras/pedidos`: lo de hoy, la **semana** con ‹ › y los proveedores sin día fijo (con
  «Poner días»). Los **pedidos atrasados** llegan con el paso B, cuando existan pedidos guardados.

### B. Pedido con sugerencia
- El pedido ya existe (paso D: `confirm_purchase_order`, sin borrador, número `PE-000001`); falta la sugerencia.
- Sugerencia por producto del proveedor: lo que falta para llegar al **mínimo** (`products.min_stock`,
  ya existe) más lo que se vendió desde el último pedido. **Ojo:** hasta que exista el punto de venta
  (fase 4) no hay ventas, así que al principio sugiere solo con el mínimo.
- Precio esperado = último costo; se puede cambiar.

### C. Mandar el pedido — hecho (sin SQL)
- Hecho: `lib/mensajePedido.ts` arma el texto y el enlace; `HojaMandarPedido` se abre al guardar y desde
  «Mandar». Pendiente: imprimir o PDF.
- Texto listo para WhatsApp (productos, presentación y cantidad) con botón que abre WhatsApp con el
  mensaje escrito; **el dueño lo envía**, EVI no manda nada solo. También imprimir o PDF.

### D. Recibir contra el pedido — hecho (SQL 30)
- Hecho junto con el pedido básico (sin sugerencia): `/compras/pedidos/nuevo`, «Por llegar» y «Cerrar».
- «Recibir» desde el pedido trae las líneas pedidas; se marca lo que llegó (de menos, de más o
  distinto). `confirm_purchase_receipt` ya acepta `order_id` y `order_line_id` y suma `qty_received`.
- Estado del pedido: `recibida_parcial` o `recibida` según lo que llegó; cerrar a mano lo que ya no
  va a llegar. Al anular una entrega (SQL 28) el estado vuelve solo (trigger de 30); si el pedido se
  cerró a mano, sigue cerrado.
- Llegó más de lo pedido: tolerancia por línea (estudio X05).
- Pedido nuevo paso a paso (proveedor → cuándo → productos → revisar), con la misma ficha que
  recibir: cada producto lleva sus bonificaciones dentro del mismo ticket.
- Bonificación que llega en otro camión después de completar lo pagado: el pedido ya está
  `recibida`, así que se recibe sin pedido (pendiente decidir si conviene aceptarla).

## Orden sugerido

A → D → B → C. Con A y D ya se ve el calendario y la recepción deja de escribirse a mano; la sugerencia
mejora cuando haya ventas.
