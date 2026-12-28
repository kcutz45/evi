# Vender sin internet — plan

Pedido del dueño (28-dic-2026): si se va el internet, seguir vendiendo; al volver, que las ventas se suban solas.
Sin chocar con lo que está en curso y con Shopify como referencia. **Nada de esto está programado todavía.**

## Qué hace Shopify POS

- Sin internet se vende con **efectivo y pagos manuales**; las órdenes se suben solas al volver y también hay un botón para sincronizar.
- Hay que haber **entrado antes**: si se cierra la sesión sin internet, no se puede volver a entrar.
- Sin internet **no** hay: crear productos, editar clientes, devoluciones ni descuentos automáticos.
- El inventario no se sincroniza mientras no hay conexión.

Fuente: <https://help.shopify.com/en/manual/sell-in-person/shopify-pos/selling-offline>

## Qué ya tenemos a favor

- Cada venta lleva una **clave única** (`confirm_sale`, `idem_begin`): subirla dos veces no la duplica.
- El ticket y sus precios se calculan en el dispositivo (`ticketMadre.ts`, `lineasMadre.ts`).

## Qué lo impide hoy

- `/vender` se abre y busca productos en el servidor.
- `confirm_sale` rechaza la venta si no hay existencia, si cambió el precio o si el turno ya cerró. En una venta que **ya ocurrió**, rechazarla sería perderla.
- Usa la hora en que llega, no la hora en que se vendió.

## Etapas (cada una se publica sola)

1. **Abrir sin internet.** Aplicación instalable, copia de `/vender` y de los productos con precios, códigos y existencia. Aviso «Sin conexión». Todavía no cobra. No toca la base.
2. **Base de datos.** Función nueva para ventas hechas sin conexión: respeta el precio cobrado y la hora real, la guarda aunque falte existencia y la marca «Por revisar». `confirm_sale` no cambia, así que la venta normal no corre riesgo.
3. **Cobrar en efectivo.** La venta queda en el dispositivo y el ticket dice «Pendiente de subir», con número provisional. Al volver el internet se suben en orden; también con un botón. No deja cerrar caja ni salir con ventas pendientes.
4. **Revisión.** Lista de ventas con diferencias (existencia negativa, precio que había cambiado) para el Dueño o el Gerente.

Fuera de la primera versión: crédito, tarjeta y transferencia, combos, anular y crear clientes o productos.

## Para no chocar

- Rama propia, después de publicar la venta, la guía y el Excel.
- Archivos nuevos en `src/lib/sinConexion/`. Lo existente solo se toca en dos puntos: `useBuscadorVenta.ts` (de dónde lee) y `useCobroVenta.ts` (dónde guarda si no hay red).

## Riesgos

- **iPhone:** no sube nada en segundo plano; se suben al abrir EVI. Hay que probar si conserva los datos mucho tiempo sin abrirse.
- Si se borran los datos del navegador antes de subir, esas ventas se pierden: por eso el aviso siempre visible.
- **Dos cajas sin conexión** pueden vender la misma última unidad. No se puede evitar sin red; se detecta al subir.

## Falta que decida el dueño

1. Dos cajas venden la última unidad: ¿se aceptan ambas y se avisa? (recomendado) ¿O se limita cuánto vende cada caja sin conexión?
2. ¿Solo efectivo al inicio? (recomendado, como Shopify)
