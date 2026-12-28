# Impresoras, también sin internet — plan

Pedido del dueño (28-dic-2026): conectar gran variedad de impresoras y seguir imprimiendo cuando se va el internet.
Todavía no hay impresoras compradas. **Nada de esto está programado todavía.**

## Lo primero que hay que saber

- **Imprimir no necesita internet.** Por cable o Bluetooth no hace falta red; una impresora de red solo necesita el router encendido.
- **Lo que hoy falta es vender sin internet** (`docs/VENTA_SIN_INTERNET.md`). Sin eso no hay ticket nuevo que imprimir.
- **Si se va la luz**, se apagan router e impresora de mostrador. Para eso sirve una portátil con batería o un respaldo (UPS).

## Qué hay hoy

- Un solo diseño de ticket, de 80 mm, con la ventana de impresión del navegador (`Ticket80mm.tsx`). También etiquetas de 50 × 25 mm y hoja carta.
- Sirve con cualquier impresora instalada en el equipo, pero siempre abre la ventana de impresión.
- Faltan: papel de 58 mm, imprimir solo al cobrar, elegir impresora, cortar el papel y abrir la gaveta de dinero.
- A favor: los datos del ticket están separados del dibujo (`DatosTicket80mm` en `ticketImpresion.ts`) y, al cobrar, se arman en el dispositivo.

## Qué se puede en cada equipo

| Equipo | Camino recomendado | Sin internet | Límite |
|---|---|---|---|
| Computadora Windows, por USB o red | Impresora instalada en Windows y ventana del navegador | Sí | Para imprimir sin ventana hay que configurar Chrome o usar un programa puente |
| Teléfono Android, por Bluetooth | Conexión directa desde Chrome | Sí | Hay que probar cada modelo; si no conecta, una aplicación de impresión como RawBT |
| Teléfono Android, por red o USB | Aplicación de impresión como RawBT | Sí | Se instala aparte y puede tener costo |
| iPhone o iPad | Impresora compatible con AirPrint, en la misma red | Sí | Safari no permite conexión directa por USB ni Bluetooth: la mayoría de las portátiles económicas no sirven |

Dos límites del navegador:

- En Windows, el controlador de la impresora suele bloquear la conexión USB directa. Por eso ahí se usa la impresora instalada o un puente.
- Una página web no puede hablar directo con una impresora de red común (puerto 9100). Algunas, como varias Epson, aceptan páginas web; Chrome pide permiso para usar la red local.

## Etapas (cada una se publica sola)

1. **Ajustes de impresión.** Papel de 58 u 80 mm, copias, preguntar cuándo se cobra y «Imprimir prueba». Se guarda en cada dispositivo, porque cada caja tiene su impresora. Sirve con todo lo que ya esté instalado. No toca la base.
2. **Conexión directa en Android.** Conectar una vez por Bluetooth; después imprime sin ventana, corta el papel y abre la gaveta.
3. **Computadora sin ventana.** Primero, la opción de Chrome que imprime directo en la impresora predeterminada (sin costo). Solo si no alcanza, un programa puente como QZ Tray, que pide un certificado de pago o uno propio para no mostrar avisos.
4. **Ticket de ventas sin conexión.** Va con la etapa 3 de la venta sin internet: número provisional y «Pendiente de subir».

Las etapas 1 y 2 no dependen de la venta sin internet.

## Imprimir primero y cobrar después (decidido por el dueño, 28-dic-2026)

El ticket no sale solo: **el sistema pregunta en qué momento se cobra**, porque a veces se imprime primero y el dinero llega después.

- **Cobrar ahora:** como hoy; al terminar se ofrece imprimir.
- **Cobrar después:** se imprime y la venta queda **por recaudar**, con el ticket marcado «Pendiente de pago».

Propuesta para «por recaudar» (sin programar):

- El dinero **no entra a caja** hasta recibirlo. Al cobrar se elige la forma de pago y entra al turno abierto en ese momento, no al de la venta.
- Una lista «Por recaudar» en Caja: cuánto falta, de quién y desde cuándo, con el botón «Cobrar». Al cerrar el turno se muestra aparte, para que no parezca faltante.
- No es lo mismo que el fiado: el fiado pide cliente, plazo y a veces autorización; esto es dinero que se espera pronto.
- Al cobrar se puede imprimir otra vez, ya como pagado.
- Necesita un SQL nuevo. La pregunta va con la etapa 1; «Cobrar después», en su propia entrega.

### Venta como pedido (el dueño lo mencionó el 28-dic-2026; falta confirmar los detalles)

En Vender también se podrá hacer la venta como **pedido**: el cliente encarga y se entrega después. Hoy no existe (solo hay pedidos a
proveedores). Propuesta:

| | Mercadería | Dinero |
|---|---|---|
| Cobrar ahora | Sale | Entra a caja |
| Por recaudar | Sale | Entra al cobrarlo |
| Pedido | Se aparta al tomarlo (decidido, 28-dic-2026); sale al entregar | Anticipo si lo hay; el resto, al entregar o por recaudar |

- Se arma en Vender igual que una venta; al final se elige «Guardar como pedido», con cliente y fecha de entrega.
- Imprime una hoja de pedido, no un ticket de venta. Al entregarlo se convierte en venta sin escribirlo de nuevo.
- Aparece en el calendario del Dashboard el día de entrega.
- Comparte la base con «por recaudar»: conviene diseñar los dos en un solo SQL.

## Reglas

- **La venta nunca depende de la impresora.** Si no hay papel o no conecta, la venta queda guardada y se ofrece «Reintentar».
- No se reimprime solo: si no se sabe si salió, se pregunta. La segunda copia dice «Reimpresión».
- Abrir la gaveta sin una venta se registra con quién y cuándo. Sin conexión, se registra al volver.
- El ticket sigue diciendo «No sustituye factura (FEL)».

## Cómo se arma

- `src/lib/impresion/`: convierte `DatosTicket80mm` a las órdenes que entienden las térmicas (ESC/POS), con tildes, «ñ» y «Q» probadas en papel.
- `src/services/impresion/`: una pieza por camino (navegador, Bluetooth, puente) con las mismas funciones: conectar, imprimir y estado.
- `useImpresora`: elige el camino guardado. `CobroListo`, `HojaTicketVenta` y las etiquetas dejan de llamar a `window.print()` directamente.
- Conviene no depender de una marca: ESC/POS lo usa la mayoría de térmicas. Epson y Star se agregan solo si un cliente las tiene.

## Qué comprar para probar

No compre varias todavía. Con dos se cubre casi todo:

1. **Mostrador:** térmica de 80 mm, ESC/POS, con **USB y red**, corte automático y salida para gaveta.
2. **Portátil:** térmica Bluetooth con batería, ESC/POS, de 58 u 80 mm, para Android.

Compre donde acepten devolución. Si las cajas serán iPhone, avise antes: hay que buscar un modelo que confirme AirPrint con papel de ticket.

## Prueba antes de darlo por hecho

Con la impresora real, en Windows, Android y iPhone: tildes y montos, ticket de 1 y de 40 productos, papel agotado, impresora
apagada a medio ticket, dos ventas seguidas y **el cable de internet desconectado del router**. Ese último caso, también después de reiniciar el equipo.

## Falta que decida el dueño

1. ¿Las cajas de sus clientes serán computadora, Android o iPhone? Define qué etapa va después de la 1.
2. ¿Usan gaveta de dinero?
3. Al imprimir antes de cobrar, ¿la mercadería sale en ese momento? (recomendado: sí; se descuenta y queda «Por recaudar»)
4. ¿Se puede dejar por recaudar sin elegir cliente? (recomendado: sí, pero con un nombre o una nota para reconocer la venta)
5. En los pedidos, ¿piden anticipo? (recomendado: permitirlo, sin exigirlo)

## Fuentes

- Conexión directa por navegador: <https://caniuse.com/webusb>, <https://caniuse.com/web-bluetooth>, <https://caniuse.com/web-serial>
- Permiso de red local en Chrome: <https://developer.chrome.com/blog/local-network-access>
- Bloqueo del USB en Windows: <https://cellivar.github.io/WebZLP/docs/windows_driver>
- Certificados de QZ Tray: <https://github.com/qzind/tray/wiki/Generate-Certificate>
- RawBT: <https://www.apkmirror.com/apk/402d/rawbt-print-service>
- AirPrint: <https://support.apple.com/guide/deployment/dep3b4cf515>

Consultadas en resultados de búsqueda, sin probar en equipos. No se confirmó qué térmicas de ticket aceptan AirPrint ni el precio actual de QZ Tray y RawBT.
