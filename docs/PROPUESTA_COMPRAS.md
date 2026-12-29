# Propuesta: Compras y Proveedores

Estado: **etapas 1, 2 y 3 aprobadas y construidas el 28-dic-2026, publicadas en el PR 29.** La etapa 4, el mismo día, con el SQL 62. La etapa 5 espera el sí del dueño.

## El problema

Los clientes no distinguen comprar, registrar, pedir, «En ruta» y «Resumen». Tampoco encuentran a quién le deben: «Compras registradas» y «Por pagar» muestran la misma deuda y las dos tienen «Pagar».

## La regla

La pregunta es una sola: **¿dónde está la mercadería?**

| Acción | La mercadería | Entra al inventario | Dinero |
|---|---|---|---|
| Registrar una compra | Ya está en el local | Al terminar | Al terminar: efectivo, banco o crédito |
| Realizar una compra | Va en el camión | Cuando el cajero la revisa | Al comprar: efectivo, banco o crédito |
| Realizar un pedido | La entrega el proveedor después | Cuando el cajero la revisa | Al recibirla, con recordatorio de pago |

## Menús

**Compras** (la mercadería)
- **Comprar:** las tres acciones.
- **Por recibir:** lo que viene en camino, con el diseño de rutas actual. Junta los camiones y los pedidos por llegar.
- **Pedidos:** los que se están armando y los enviados.
- **Historial:** todas las compras, sin botón de pagar.

**Proveedores** (el dinero y el contacto)
- **Proveedores:** la lista, con lo que se le debe a cada uno.
- **Créditos activos:** créditos activos, vencidos, próximos vencimientos y «Pagar».
- **Pagos realizados:** abonos con fecha, forma de pago y comprobante.

## Comprar, como el punto de venta

1. Se elige el proveedor. Ese paso se cierra y queda solo su nombre con «Cambiar».
2. A la izquierda, buscador y productos; a la derecha, el ticket que va sumando.
3. Lo sugerido para ese proveedor aparece como lista por marcar.
4. En cada producto: último costo, costo promedio y, si lo hay, el proveedor con menor costo.
5. Arriba del total: efectivo disponible y cuánto queda después de esta compra.
6. «Cotizar después» saca el producto del ticket y lo deja en la lista del día, para preguntarlo en otro proveedor. La lista la ven todos los que compran, guarda el costo que dio cada uno y muestra el menor.

## Recibir

1. El cajero abre «Por recibir» y elige el camión o el pedido.
2. Compara el ticket de papel con lo ingresado. Todo inicia como llegado; solo corrige lo distinto.
3. Al dar entrada elige la bodega o tienda. Queda quién compró y quién revisó.
4. Lo que faltó queda anotado y no entra al inventario: sigue en Por recibir.

Quien revisa no cambia costos ni agrega productos, y no puede recibir más de lo comprado. Si algo de una compra ya no va a llegar, y ya está pagada, quien puede anular compras elige «Lo que falta no va a llegar» y se registra como pérdida. Al crédito todavía no se ofrece: falta que baje la deuda. Si no llegó nada, se anula la compra desde Historial y el pago vuelve a su cuenta. **Por definir:** que el proveedor devuelva solo una parte del dinero.

## Pedido con visitador

El pedido se arma por partes, se envía, llega por «Por recibir» y la fecha de pago pasa a «Créditos activos» con su recordatorio.

- «Guardar y seguir después» lo deja en Pedidos, en «Sin enviar». Otra persona con permiso para pedir puede continuarlo; si dos lo cambian a la vez, el segundo recibe un aviso y no se pisa nada.
- Se propone el visitador que pasa hoy y la fecha de pago según los días de crédito. Las dos se pueden cambiar.
- Mientras no llega, el pago se ve en el calendario. Al recibir, la compra ya trae esa fecha.

## Ticket de pedido del cliente

Cada producto dice de qué bodega o tienda se toma. El gerente ya decide en «Bodegas y tiendas» desde cuáles se vende. Con un solo lugar de venta no se escribe nada. Sale en el resumen, en el ticket impreso y en la reimpresión.

## Orden de trabajo

1. Menús y «Créditos activos» separado de las compras. **Hecha, sin SQL nuevo.**
2. Comprar como punto de venta. **Hecha, sin SQL nuevo.**
3. «Realizar una compra» y Por recibir con revisión del cajero. **Hecha, con el SQL 60** (`60_compra_en_ruta.sql`), corrido el 28-dic-2026.
4. Cotizar después y lista del día. **Hecha, con el SQL 62** (`62_cotizar_despues.sql`), corrido el 28-dic-2026.
5. Pedido con visitador y ubicación en el ticket. **Hecha.** El pedido necesita el SQL 63 (`63_pedido_visitador.sql`), corrido el 29-dic-2026; el ticket no necesita SQL.

